package co.driveflow.learning;

import static co.driveflow.shared.ApiError.require;

import co.driveflow.identity.Actor;
import co.driveflow.scheduling.Bookings;
import co.driveflow.shared.Commands;
import co.driveflow.shared.Store;
import java.sql.Timestamp;
import java.time.Clock;
import java.util.*;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
public class Learning {
  private static final String STATUS = "status";

  final Commands commands;
  final Store s;
  final Bookings bookings;
  final Clock clock;

  public Learning(Store s, Bookings bookings, Clock clock, Commands commands) {
    this.commands = commands;
    this.s = s;
    this.bookings = bookings;
    this.clock = clock;
  }

  public record Mark(
      UUID bookingId, Boolean present, String comments, Map<String, Integer> scores) {}

  public record Close(List<Mark> marks) {}

  public record Review(int stars, String comment) {}

  @GetMapping("/events/{id}")
  public Object event(@PathVariable UUID id) {
    var e =
        s.one(
            "select id,instructor_id,starts_at,ends_at,kind,status,version from calendar_event"
                + " where id=? and kind in('PRACTICE','THEORY')",
            id);
    require(
        Actor.get().admin() || Actor.get().id().equals(e.get("instructor_id")),
        404,
        "Clase no disponible.");
    return e;
  }

  @GetMapping("/events/{id}/roster")
  public Object roster(@PathVariable UUID id) {
    var ev = s.one("select instructor_id from calendar_event where id=?", id);
    var a = Actor.get();
    require(a.admin() || a.id().equals(ev.get("instructor_id")), 404, "Clase no disponible.");
    return s.rows(
        "select b.id,u.display_name as name,b.status from booking b join app_user u on"
            + " u.id=b.student_id where b.event_id=? and b.status<>'CANCELLED' order by"
            + " u.display_name,b.id",
        id);
  }

  @Transactional
  @PostMapping("/events/{id}/close")
  public Object close(
      @PathVariable UUID id,
      @RequestBody Close cmd,
      @RequestHeader("If-Match") String version,
      @RequestHeader("Idempotency-Key") UUID key) {
    Actor.get().only("INSTRUCTOR");
    s.lock();
    var ev =
        s.one(
            "select * from calendar_event where id=? and instructor_id=? and kind in"
                + " ('PRACTICE','THEORY')",
            id,
            Actor.get().id());
    var replay = commands.begin(key, "close" + id + version + cmd);
    if (replay != null) return replay.body();
    require(version.equals("\"" + ev.get("version") + "\""), 412, "La clase ya cambió.");
    require(
        "PLANNED".equals(ev.get(STATUS))
            && !((Timestamp) ev.get("ends_at")).toInstant().isAfter(clock.instant()),
        409,
        "La clase debe haber terminado.");
    var pending = s.rows("select id from booking where event_id=? and status='BOOKED'", id);
    Set<UUID> ids = new HashSet<>();
    pending.forEach(r -> ids.add((UUID) r.get("id")));
    require(
        cmd.marks() != null && cmd.marks().size() == ids.size(), 422, "Completa toda la lista.");
    for (Mark m : cmd.marks()) {
      require(m != null && m.present() != null, 422, "Indica presente o ausente.");
      require(ids.remove(m.bookingId()), 422, "Asistencia duplicada o ajena.");
      boolean evaluate = Boolean.TRUE.equals(m.present()) && ev.get("kind").equals("PRACTICE");
      if (evaluate) {
        evaluatePractice(m);
      } else
        require(
            (m.scores() == null || m.scores().isEmpty())
                && (m.comments() == null || m.comments().isBlank()),
            422,
            "Esta marca no admite evaluación.");
      s.db.update(
          "update booking set status=?,version=version+1 where id=?",
          Boolean.TRUE.equals(m.present()) ? "ATTENDED" : "ABSENT",
          m.bookingId());
      UUID recipient =
          s.id(
              "insert into notification(user_id,booking_id,kind) select student_id,id,'EVALUATED'"
                  + " from booking where id=? returning user_id",
              m.bookingId());
      s.inboxChanged(recipient);
    }
    s.db.update("update calendar_event set status='FINISHED',version=version+1 where id=?", id);
    s.db.update(
        """
        update enrollment e set status='COMPLETED',version=version+1 where status='ACTIVE'
        and e.id in(select enrollment_id from booking where event_id=?)
        and not exists(select from v_enrollment_hours h where h.enrollment_id=e.id and completed<target)
        """,
        id);
    var result = Map.of(STATUS, "FINISHED");
    commands.finish(key, id, 200, result);
    s.audit("CLOSED", "event", id, key);
    return result;
  }

  private void evaluatePractice(Mark m) {
    require(
        m.comments() != null
            && !m.comments().isBlank()
            && m.comments().length() <= 1000
            && m.scores() != null
            && m.scores()
                .keySet()
                .equals(Set.of("PARKING", "SIGNALS", "CONTROL", "SLOPES", "OBSERVATION")),
        422,
        "Completa la observación y las cinco competencias.");
    s.db.update(
        "insert into evaluation(booking_id,comments) values(?,?)", m.bookingId(), m.comments());
    m.scores()
        .forEach(
            (skill, n) -> {
              require(n != null && n >= 1 && n <= 5, 422, "Nota fuera de rango.");
              s.db.update("insert into skill_score values(?,?,?)", m.bookingId(), skill, n);
            });
  }

  @GetMapping("/bookings/{id}/evaluation")
  public Object evaluation(@PathVariable UUID id) {
    bookings.detail(id);
    var ev = s.one("select comments from evaluation where booking_id=?", id);
    return Map.of(
        "comments",
        ev.get("comments"),
        "scores",
        s.rows("select skill,score from skill_score where booking_id=? order by skill", id));
  }

  @GetMapping("/bookings/{id}/review")
  public Object review(@PathVariable UUID id) {
    bookings.detail(id);
    return s.one("select stars,comment from review where booking_id=?", id);
  }

  @Transactional
  @PostMapping("/bookings/{id}/review")
  public Object rate(@PathVariable UUID id, @RequestBody Review r) {
    var b = bookings.detail(id);
    require(Actor.get().id().equals(b.get("studentId")), 403, "Solo el titular puede reseñar.");
    require(
        b.get(STATUS).equals("ATTENDED")
            && r.stars() >= 1
            && r.stars() <= 5
            && (r.comment() == null || r.comment().length() <= 500),
        422,
        "La reseña requiere asistencia y entre una y cinco estrellas.");
    s.db.update(
        "insert into review(booking_id,stars,comment) values(?,?,?)", id, r.stars(), r.comment());
    s.audit("REVIEW", "booking", id, UUID.randomUUID());
    return review(id);
  }
}
