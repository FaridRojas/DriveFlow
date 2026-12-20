package co.driveflow.scheduling;

import static co.driveflow.shared.ApiError.require;

import co.driveflow.identity.Actor;
import co.driveflow.shared.Store;
import java.time.*;
import java.util.*;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
public class CalendarAdmin {
  private static final String WINDOWS = "windows";
  private static final String INSTRUCTOR_ID = "instructor_id";
  private static final String THEORY_SESSIONS = "theory-sessions";

  final Store s;

  final Clock clock;

  public CalendarAdmin(Store s, Clock clock) {
    this.clock = clock;
    this.s = s;
  }

  public record Entry(
      UUID instructorId,
      UUID vehicleId,
      UUID courseId,
      OffsetDateTime startsAt,
      OffsetDateTime endsAt,
      Integer capacity,
      Integer repeatWeeks,
      String reason) {}

  void owner(UUID teacher) {
    var a = Actor.get();
    require(
        a.admin() || a.role().equals("INSTRUCTOR") && a.id().equals(teacher),
        403,
        "Agenda no autorizada.");
  }

  @GetMapping("/{type:windows|blocks|theory-sessions}")
  public Object list(@PathVariable String type) {
    var a = Actor.get();
    require(!a.role().equals("STUDENT"), 403, "Sin permiso.");
    String sql =
        switch (type) {
          case WINDOWS -> "select * from work_window where true";
          case "blocks" ->
              "select * from calendar_event where kind like '%BLOCK' and status='PLANNED'";
          default -> "select * from calendar_event where kind='THEORY' and status='PLANNED'";
        };
    return a.admin()
        ? s.rows(sql + " order by starts_at")
        : s.rows(sql + " and instructor_id=? order by starts_at", a.id());
  }

  @PostMapping("/{type:windows|blocks|theory-sessions}")
  @Transactional
  public Object add(@PathVariable String type, @RequestBody Entry e) {
    var a = Actor.get();
    owner(e.instructorId());
    s.lock();
    require(e.startsAt() != null, 422, "Falta el inicio.");
    UUID id;
    if (type.equals(THEORY_SESSIONS)) {
      id = publishTheory(a, e);
    } else {
      require(e.endsAt() != null && e.endsAt().isAfter(e.startsAt()), 422, "Revisa el intervalo.");
      if (type.equals(WINDOWS)) {
        id = addWindows(e);
      } else {
        require(
            (e.vehicleId() == null) != (e.instructorId() == null)
                && e.reason() != null
                && !e.reason().isBlank(),
            422,
            "Selecciona un recurso e indica el motivo.");
        id =
            s.id(
                "insert into"
                    + " calendar_event(kind,instructor_id,vehicle_id,starts_at,ends_at,note,created_by)"
                    + " values(?,?,?,?,?,?,?) returning id",
                e.vehicleId() == null ? "INSTRUCTOR_BLOCK" : "VEHICLE_BLOCK",
                e.instructorId(),
                e.vehicleId(),
                e.startsAt(),
                e.endsAt(),
                e.reason(),
                a.id());
      }
    }
    s.audit("CREATED", type, id, UUID.randomUUID());
    return Map.of("id", id);
  }

  private UUID addWindows(Entry e) {
    int repeats = e.repeatWeeks() == null ? 1 : e.repeatWeeks();
    require(repeats >= 1 && repeats <= 52, 422, "Repetición inválida.");
    UUID id = null;
    for (int i = 0; i < repeats; i++)
      id =
          s.id(
              "insert into work_window(instructor_id,starts_at,ends_at) values(?,?,?) returning"
                  + " id",
              e.instructorId(),
              e.startsAt().plusWeeks(i),
              e.endsAt().plusWeeks(i));
    return id;
  }

  private UUID publishTheory(Actor a, Entry e) {
    a.only("ADMIN");
    require(
        e.startsAt().getMinute() == 0
            && e.startsAt().getSecond() == 0
            && e.startsAt().getNano() == 0
            && e.startsAt().isAfter(OffsetDateTime.now(clock))
            && e.capacity() != null
            && e.capacity() >= 2
            && e.capacity() <= 50,
        422,
        "Hora o capacidad inválida.");
    require(
        s.yes(
            "select exists(select from work_window w join instructor i on"
                + " i.user_id=w.instructor_id join app_user u on u.id=i.user_id where"
                + " i.can_theory and u.enabled and instructor_id=? and starts_at<=? and"
                + " ends_at>=?)",
            e.instructorId(),
            e.startsAt(),
            e.startsAt().plusHours(1)),
        409,
        "Falta jornada habilitada.");
    return s.id(
        "insert into"
            + " calendar_event(kind,course_id,instructor_id,starts_at,ends_at,capacity,created_by)"
            + " values('THEORY',?,?,?,?,?,?) returning id",
        e.courseId(),
        e.instructorId(),
        e.startsAt(),
        e.startsAt().plusHours(1),
        e.capacity(),
        a.id());
  }

  @Transactional
  @PatchMapping("/windows/{id}")
  public Object adjust(@PathVariable UUID id, @RequestBody Entry e) {
    s.lock();
    var w = s.one("select * from work_window where id=?", id);
    owner((UUID) w.get(INSTRUCTOR_ID));
    require(
        e.startsAt() != null && e.endsAt() != null && e.endsAt().isAfter(e.startsAt()),
        422,
        "Revisa el intervalo.");
    require(
        !s.yes(
            "select exists(select from calendar_event where instructor_id=? and status='PLANNED'"
                + " and starts_at<? and ends_at>? and (starts_at<? or ends_at>?))",
            w.get(INSTRUCTOR_ID),
            w.get("ends_at"),
            w.get("starts_at"),
            e.startsAt(),
            e.endsAt()),
        409,
        "El recorte dejaría una clase o bloqueo fuera de jornada.");
    s.db.update(
        "update work_window set starts_at=?,ends_at=? where id=?", e.startsAt(), e.endsAt(), id);
    s.audit("UPDATED", WINDOWS, id, UUID.randomUUID());
    return Map.of("id", id);
  }

  @Transactional
  @DeleteMapping("/{type:windows|blocks|theory-sessions}/{id}")
  public Object remove(@PathVariable String type, @PathVariable UUID id) {
    s.lock();
    if (type.equals(WINDOWS)) {
      var w = s.one("select * from work_window where id=?", id);
      owner((UUID) w.get(INSTRUCTOR_ID));
      require(
          !s.yes(
              "select exists(select from calendar_event where instructor_id=? and status='PLANNED'"
                  + " and starts_at<? and ends_at>?)",
              w.get(INSTRUCTOR_ID),
              w.get("ends_at"),
              w.get("starts_at")),
          409,
          "La jornada tiene clases o bloqueos.");
      s.db.update("delete from work_window where id=?", id);
    } else {
      var e =
          s.one(
              "select * from calendar_event where id=? and status='PLANNED' and "
                  + (type.equals("blocks") ? "kind like '%BLOCK'" : "kind='THEORY'"),
              id);
      owner((UUID) e.get(INSTRUCTOR_ID));
      if (type.equals(THEORY_SESSIONS)) {
        Actor.get().only("ADMIN");
        require(
            !s.yes("select exists(select from booking where event_id=? and status='BOOKED')", id),
            409,
            "Resuelve las plazas reservadas.");
      }
      s.db.update("update calendar_event set status='CANCELLED',version=version+1 where id=?", id);
    }
    s.audit("REMOVED", type, id, UUID.randomUUID());
    return Map.of("id", id);
  }
}
