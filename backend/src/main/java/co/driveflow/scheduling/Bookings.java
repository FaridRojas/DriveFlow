package co.driveflow.scheduling;

import static co.driveflow.shared.ApiError.require;

import co.driveflow.identity.Actor;
import co.driveflow.shared.Commands;
import co.driveflow.shared.Store;
import java.sql.Timestamp;
import java.time.*;
import java.util.*;
import org.springframework.http.*;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
public class Bookings {
  private static final String STUDENT_COLUMN = "student_id";
  private static final String STUDENT_FIELD = "studentId";
  private static final String BOOKED = "BOOKED";
  private static final String STATUS = "status";
  private static final String PRACTICE = "PRACTICE";
  private static final String COURSE_ID = "course_id";

  final Store s;
  final Clock clock;
  final Commands commands;

  public Bookings(Store s, Clock clock, Commands commands) {
    this.s = s;
    this.clock = clock;
    this.commands = commands;
  }

  public record Choice(
      UUID enrollmentId,
      String kind,
      OffsetDateTime startsAt,
      UUID instructorId,
      UUID vehicleId,
      UUID eventId) {}

  public record Change(String reason, Choice destination) {}

  Map<String, Object> enrollment(UUID en) {
    var row =
        s.one(
            "select e.*,u.enabled from enrollment e join app_user u on u.id=e.student_id where"
                + " e.id=?",
            en);
    var a = Actor.get();
    require(a.admin() || a.id().equals(row.get(STUDENT_COLUMN)), 404, "Matrícula no disponible.");
    return row;
  }

  @GetMapping("/me/enrollments")
  public Object mine() {
    return s.rows(
        "select e.id,c.name,e.status,e.fee_cop as fee from enrollment e join course c on"
            + " c.id=e.course_id where e.student_id=? order by c.name",
        Actor.get().id());
  }

  @GetMapping("/enrollments/{id}/progress")
  public Object progress(@PathVariable UUID id) {
    enrollment(id);
    return s.rows(
        "select kind,target,reserved,completed,available from v_enrollment_hours where"
            + " enrollment_id=? order by kind",
        id);
  }

  @GetMapping("/availability/instructors")
  public Object teachers() {
    return s.rows(
        "select u.id,u.display_name as name from app_user u join instructor i on i.user_id=u.id"
            + " where u.enabled order by name");
  }

  @Transactional
  @GetMapping("/availability")
  public Object offers(
      @RequestParam UUID enrollmentId,
      @RequestParam String kind,
      @RequestParam OffsetDateTime from,
      @RequestParam OffsetDateTime to,
      @RequestParam(required = false) UUID instructorId,
      @RequestParam(required = false) String transmission,
      @RequestParam(required = false) UUID replacingBookingId,
      @RequestParam(defaultValue = "0") int page,
      @RequestParam(defaultValue = "50") int size) {
    require(
        to.isAfter(from) && Duration.between(from, to).compareTo(Duration.ofDays(7)) <= 0,
        422,
        "Elige un período de hasta siete días.");
    if (replacingBookingId != null) {
      s.lock();
      var original = detail(replacingBookingId);
      var a = Actor.get();
      require(
          (a.admin() || a.id().equals(original.get(STUDENT_FIELD)))
              && enrollmentId.equals(original.get("enrollmentId"))
              && kind.equals(original.get("kind"))
              && BOOKED.equals(original.get(STATUS)),
          422,
          "Reserva incompatible.");
      s.db.update(
          "update booking set status='CANCELLED',cancel_reason='Simulación' where id=?",
          replacingBookingId);
      if (kind.equals(PRACTICE))
        s.db.update(
            "update calendar_event set status='CANCELLED' where id=?", original.get("eventId"));
      org.springframework.transaction.interceptor.TransactionAspectSupport
          .currentTransactionStatus()
          .setRollbackOnly();
    }
    var en = enrollment(enrollmentId);
    require(Set.of("THEORY", PRACTICE).contains(kind), 422, "Modalidad inválida.");
    if (!Boolean.TRUE.equals(en.get("enabled"))
        || !"ACTIVE".equals(en.get(STATUS))
        || !balance(enrollmentId, kind)) return List.of();
    boolean practice = kind.equals(PRACTICE);
    String source =
        practice
            ? """
            select null::uuid event_id,instructor_id,teacher,vehicle_id,model,transmission,starts_at,ends_at,1 seats from practice_slot
            """
            : """
            select e.id event_id,instructor_id,u.display_name teacher,null::uuid vehicle_id,null::text model,null::text transmission,starts_at,ends_at,
            capacity-(select count(*) from booking b where b.event_id=e.id and b.status<>'CANCELLED') seats
            from calendar_event e join app_user u on u.id=instructor_id and u.enabled join instructor i on i.user_id=u.id and i.can_theory
            where kind='THEORY' and status='PLANNED' and course_id=?
            """;
    List<Object> p = new ArrayList<>();
    if (!practice) p.add(en.get(COURSE_ID));
    p.add(from);
    p.add(to);
    p.add(Timestamp.from(clock.instant().plusSeconds(7200)));
    p.add(Timestamp.from(clock.instant().plus(Duration.ofDays(30))));
    p.add(en.get(STUDENT_COLUMN));
    String filter = "";
    if (instructorId != null) {
      filter += " and instructor_id=?";
      p.add(instructorId);
    }
    if (transmission != null && !transmission.isBlank()) {
      filter += " and transmission=?";
      p.add(transmission);
    }
    return s.page(
        "select event_id as \"eventId\", instructor_id as \"instructorId\",teacher,vehicle_id as"
            + " \"vehicleId\",model,transmission,starts_at as \"startsAt\",ends_at as"
            + " \"endsAt\",seats from ("
            + source
            + ") x where starts_at>=? and starts_at<? and starts_at between ? and ? and seats>0 and"
            + " not exists(select from booking b where b.student_id=? and b.status<>'CANCELLED' and"
            + " b.starts_at<x.ends_at and b.ends_at>x.starts_at)"
            + filter,
        "\"startsAt\",teacher,model,\"instructorId\",\"vehicleId\",\"eventId\"",
        p,
        page,
        size);
  }

  boolean balance(UUID en, String kind) {
    return s.yes(
        "select exists(select from v_enrollment_hours where enrollment_id=? and kind=? and"
            + " available>0)",
        en,
        kind);
  }

  @GetMapping("/agenda")
  public Object agenda(
      @RequestParam(required = false) String status,
      @RequestParam(required = false) OffsetDateTime from,
      @RequestParam(required = false) OffsetDateTime to,
      @RequestParam(required = false) UUID instructorId,
      @RequestParam(required = false) UUID vehicleId,
      @RequestParam(defaultValue = "0") int page,
      @RequestParam(defaultValue = "50") int size) {
    var a = Actor.get();
    var params = new ArrayList<Object>();
    String sql = "select * from booking_detail where true";
    if (!a.admin()) {
      sql += a.role().equals("STUDENT") ? " and \"studentId\"=?" : " and \"instructorId\"=?";
      params.add(a.id());
    }
    if (status != null) {
      sql += " and status=?";
      params.add(status);
    }
    if (from != null) {
      sql += " and \"startsAt\">=?";
      params.add(from);
    }
    if (to != null) {
      sql += " and \"startsAt\"<?";
      params.add(to);
    }
    if (instructorId != null) {
      sql += " and \"instructorId\"=?";
      params.add(instructorId);
    }
    if (vehicleId != null) {
      sql += " and \"eventId\" in(select id from calendar_event where vehicle_id=?)";
      params.add(vehicleId);
    }
    return s.page(sql, "\"startsAt\",id", params, page, size);
  }

  @GetMapping("/bookings/{id}")
  public Map<String, Object> detail(@PathVariable UUID id) {
    var d = s.one("select * from booking_detail where id=?", id);
    var a = Actor.get();
    require(
        a.admin() || a.id().equals(d.get(STUDENT_FIELD)) || a.id().equals(d.get("instructorId")),
        404,
        "Reserva no disponible.");
    return d;
  }

  void record(UUID id, UUID key, int code, String action) {
    var booking = detail(id);
    commands.finish(key, id, code, booking);
    s.inboxChanged((UUID) booking.get(STUDENT_FIELD));
    s.audit(action, "booking", id);
    s.db.update(
        "insert into notification(user_id,booking_id,kind) select student_id,id,? from booking"
            + " where id=? on conflict do nothing",
        action,
        id);
  }

  @PostMapping("/bookings")
  @Transactional
  public ResponseEntity<?> book(@RequestBody Choice c, @RequestHeader("Idempotency-Key") UUID key) {
    var prior = commands.begin(key, "book" + c);
    UUID id;
    Object result;
    if (prior != null) {
      id = prior.resource();
      var current = detail(id);
      result = prior.body() != null ? prior.body() : current;
    } else {
      id = create(c, null);
      record(id, key, 201, BOOKED);
      result = detail(id);
    }
    return ResponseEntity.created(java.net.URI.create("/api/v1/bookings/" + id)).body(result);
  }

  UUID create(Choice c, UUID replaces) {
    if (c == null) throw new IllegalArgumentException("Destino obligatorio");
    require(
        c.enrollmentId() != null && c.kind() != null, 422, "Falta la matrícula o la modalidad.");
    var en = enrollment(c.enrollmentId());
    require(
        Boolean.TRUE.equals(en.get("enabled"))
            && "ACTIVE".equals(en.get(STATUS))
            && balance(c.enrollmentId(), c.kind()),
        409,
        "No hay horas libres.");
    UUID event;
    if (c.kind().equals(PRACTICE)) {
      require(
          c.startsAt() != null
              && c.vehicleId() != null
              && c.instructorId() != null
              && c.eventId() == null,
          422,
          "Faltan los recursos de práctica.");
      require(
          s.yes(
              "select exists(select from practice_slot where starts_at=? and instructor_id=? and"
                  + " vehicle_id=?)",
              c.startsAt(),
              c.instructorId(),
              c.vehicleId()),
          409,
          "La franja dejó de estar disponible.");
      event =
          s.id(
              "insert into"
                  + " calendar_event(kind,course_id,instructor_id,vehicle_id,starts_at,ends_at,created_by)"
                  + " values('PRACTICE',?,?,?,?,?,?) returning id",
              en.get(COURSE_ID),
              c.instructorId(),
              c.vehicleId(),
              c.startsAt(),
              c.startsAt().plusHours(1),
              Actor.get().id());
    } else {
      require(
          "THEORY".equals(c.kind())
              && c.eventId() != null
              && c.vehicleId() == null
              && c.instructorId() == null
              && c.startsAt() == null,
          422,
          "Selecciona una sesión teórica.");
      event = c.eventId();
    }
    var ev =
        s.one(
            "select e.* from calendar_event e join app_user u on u.id=e.instructor_id and u.enabled"
                + " where e.id=? and kind=? and course_id=? and status='PLANNED'",
            event,
            c.kind(),
            en.get(COURSE_ID));
    Instant start = ((Timestamp) ev.get("starts_at")).toInstant(), now = clock.instant();
    require(Rules.bookable(start, now), 422, "Horario fuera de la ventana de reserva.");
    var seats =
        s.rows(
            "select n from generate_series(1,?::int) n where not exists(select from booking where"
                + " event_id=? and seat=n and status<>'CANCELLED') order by n limit 1",
            ev.get("capacity"),
            event);
    require(!seats.isEmpty(), 409, "Se agotaron las plazas.");
    return s.id(
        """
        insert into booking(event_id,enrollment_id,student_id,course_id,starts_at,ends_at,capacity,seat,replaces_id,created_by)
        select id,?,?,course_id,starts_at,ends_at,capacity,?,?,? from calendar_event where id=? returning id
        """,
        c.enrollmentId(),
        en.get(STUDENT_COLUMN),
        seats.getFirst().get("n"),
        replaces,
        Actor.get().id(),
        event);
  }

  @Transactional
  @PostMapping("/bookings/{id}/{action:move|cancel}")
  public ResponseEntity<?> change(
      @PathVariable UUID id,
      @PathVariable String action,
      @RequestBody Change command,
      @RequestHeader("Idempotency-Key") UUID key,
      @RequestHeader("If-Match") String version) {
    var previous = commands.begin(key, action + id + version + command);
    boolean move = action.equals("move");
    if (previous != null) {
      var current = detail(previous.resource());
      return ResponseEntity.status(move ? 201 : 200)
          .body(previous.body() != null ? previous.body() : current);
    }
    var d = detail(id);
    var a = Actor.get();
    require(a.admin() || a.id().equals(d.get(STUDENT_FIELD)), 403, "Sin permiso.");
    require(version.equals("\"" + d.get("version") + "\""), 412, "La reserva cambió.");
    Instant start = ((Timestamp) d.get("startsAt")).toInstant();
    require(
        BOOKED.equals(d.get(STATUS)) && Rules.changeable(start, clock.instant(), a.admin()),
        409,
        "Venció el plazo de cambio.");
    require(
        command.reason() != null && !command.reason().isBlank() && command.reason().length() <= 240,
        422,
        "Indica el motivo.");
    s.db.update(
        "update booking set status='CANCELLED',cancel_reason=?,version=version+1 where id=?",
        command.reason(),
        id);
    if (d.get("kind").equals(PRACTICE))
      s.db.update(
          "update calendar_event set status='CANCELLED',version=version+1 where id=?",
          d.get("eventId"));
    if (move) {
      Choice c = command.destination();
      require(
          c != null
              && d.get("kind").equals(c.kind())
              && d.get("enrollmentId").equals(c.enrollmentId()),
          422,
          "El destino debe conservar matrícula y modalidad.");
      id = create(c, id);
    }
    record(id, key, move ? 201 : 200, move ? "MOVED" : "CANCELLED");
    return ResponseEntity.status(move ? 201 : 200).body(detail(id));
  }
}
