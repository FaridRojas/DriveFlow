package co.driveflow.academy;

import static co.driveflow.shared.ApiError.require;

import co.driveflow.identity.Actor;
import co.driveflow.shared.Store;
import java.util.*;
import org.springframework.security.crypto.argon2.Argon2PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
public class Catalogs {
  private static final String USERS = "users";
  private static final String COURSES = "courses";
  private static final String VEHICLES = "vehicles";
  private static final String ENROLLMENTS = "enrollments";
  private static final String ADMIN = "ADMIN";
  private static final String FROM_CLAUSE = " from ";
  private static final String SELECT_CLAUSE = "select ";
  private static final String BY_ID = " where id=?";
  private static final String EMAIL = "email";
  private static final String DISPLAY_NAME = "displayName";
  private static final String ODOMETER_KM = "odometerKm";
  private static final String MODEL = "model";
  private static final String TRANSMISSION = "transmission";
  private static final String PLATE = "plate";
  private static final String THEORY_HOURS = "theoryHours";
  private static final String PRACTICE_HOURS = "practiceHours";
  private static final String FEE_COP = "feeCop";
  private static final String ENABLED = "enabled";

  final Store s;
  final Argon2PasswordEncoder hash;

  public Catalogs(Store s, Argon2PasswordEncoder hash) {
    this.s = s;
    this.hash = hash;
  }

  static final Map<String, String> tables =
      Map.of(USERS, "app_user", COURSES, "course", VEHICLES, "vehicle", ENROLLMENTS, "enrollment");
  static final Map<String, String> columns =
      Map.of(
          USERS,
          "id,email,display_name,role,enabled,version",
          COURSES,
          "id,code,name,practice_hours,theory_hours,fee_cop,enabled",
          VEHICLES,
          "id,plate,model,transmission,odometer_km,enabled,version",
          ENROLLMENTS,
          "id,student_id,course_id,fee_cop,status,version");

  @GetMapping("/{type:users|courses|vehicles|enrollments}")
  public Object list(
      @PathVariable String type,
      @RequestParam(defaultValue = "0") int page,
      @RequestParam(defaultValue = "50") int size) {
    Actor.get().only(ADMIN);
    require(page >= 0 && size >= 1 && size <= 100, 422, "Paginación inválida.");
    String table = tables.get(type);
    return Map.of(
        "items",
        s.rows(
            SELECT_CLAUSE
                + columns.get(type)
                + FROM_CLAUSE
                + table
                + " order by id limit ? offset ?",
            size,
            (long) page * size),
        "total",
        s.db.queryForObject("select count(*) from " + table, Long.class),
        "page",
        page,
        "size",
        size);
  }

  @GetMapping("/{type:users|courses|vehicles|enrollments}/{id}")
  public Object get(@PathVariable String type, @PathVariable UUID id) {
    Actor.get().only(ADMIN);
    return s.one(SELECT_CLAUSE + columns.get(type) + FROM_CLAUSE + tables.get(type) + BY_ID, id);
  }

  static String field(Map<String, Object> data, String key) {
    var v = data.get(key);
    require(v instanceof String && !v.toString().isBlank(), 422, "Falta el campo " + key);
    return v.toString().trim();
  }

  static int number(Map<String, Object> d, String key) {
    require(d.get(key) instanceof Integer, 422, "Se requiere un entero en " + key);
    return (Integer) d.get(key);
  }

  @PostMapping("/{type:users|courses|vehicles|enrollments}")
  @Transactional
  public Object add(@PathVariable String type, @RequestBody Map<String, Object> d) {
    Actor.get().only(ADMIN);
    s.lock();
    UUID id;
    Set<String> allowed =
        switch (type) {
          case USERS -> Set.of(EMAIL, DISPLAY_NAME, "password", "role");
          case VEHICLES -> Set.of(PLATE, MODEL, TRANSMISSION, ODOMETER_KM);
          case COURSES -> Set.of("code", "name", PRACTICE_HOURS, THEORY_HOURS, FEE_COP);
          default -> Set.of("studentId", "courseId");
        };
    require(allowed.equals(d.keySet()), 422, "Revisa los campos del formulario.");
    switch (type) {
      case USERS -> {
        var role = field(d, "role");
        var password = field(d, "password");
        require(
            password.length() >= 12 && password.length() <= 256,
            422,
            "La contraseña requiere entre 12 y 256 caracteres.");
        id =
            s.id(
                "insert into app_user(email,display_name,password_hash,role) values(?,?,?,?)"
                    + " returning id",
                field(d, EMAIL).toLowerCase(Locale.ROOT),
                field(d, DISPLAY_NAME),
                hash.encode(password),
                role);
        if (role.equals("STUDENT")) s.db.update("insert into student(user_id) values(?)", id);
        if (role.equals("INSTRUCTOR")) s.db.update("insert into instructor(user_id) values(?)", id);
      }
      case COURSES ->
          id =
              s.id(
                  "insert into course(code,name,practice_hours,theory_hours,fee_cop)"
                      + " values(?,?,?,?,?) returning id",
                  field(d, "code"),
                  field(d, "name"),
                  number(d, PRACTICE_HOURS),
                  number(d, THEORY_HOURS),
                  number(d, FEE_COP));
      case VEHICLES ->
          id =
              s.id(
                  "insert into vehicle(plate,model,transmission,odometer_km) values(?,?,?,?)"
                      + " returning id",
                  field(d, PLATE).toUpperCase(Locale.ROOT),
                  field(d, MODEL),
                  field(d, TRANSMISSION),
                  number(d, ODOMETER_KM));
      default -> {
        UUID student = UUID.fromString(field(d, "studentId"));
        UUID course = UUID.fromString(field(d, "courseId"));
        require(
            s.yes(
                "select exists(select from student st join app_user u on u.id=st.user_id where"
                    + " u.enabled and u.id=?)",
                student),
            422,
            "Estudiante inactivo.");
        var c = s.one("select fee_cop from course where enabled and id=?", course);
        id =
            s.id(
                "insert into enrollment(student_id,course_id,fee_cop) values(?,?,?) returning id",
                student,
                course,
                c.get("fee_cop"));
      }
    }
    s.audit("CREATED", type, id);
    return get(type, id);
  }

  @Transactional
  @PatchMapping("/{type:users|courses|vehicles|enrollments}/{id}")
  public Object edit(
      @PathVariable String type, @PathVariable UUID id, @RequestBody Map<String, Object> d) {
    Actor.get().only(ADMIN);
    s.lock();
    var old = s.one(SELECT_CLAUSE + columns.get(type) + FROM_CLAUSE + tables.get(type) + BY_ID, id);
    var fields =
        switch (type) {
          case USERS -> Map.of(DISPLAY_NAME, "display_name", ENABLED, ENABLED, EMAIL, EMAIL);
          case VEHICLES ->
              Map.of(
                  MODEL,
                  MODEL,
                  ODOMETER_KM,
                  "odometer_km",
                  ENABLED,
                  ENABLED,
                  PLATE,
                  PLATE,
                  TRANSMISSION,
                  TRANSMISSION);
          case COURSES ->
              Map.of(
                  "name",
                  "name",
                  FEE_COP,
                  "fee_cop",
                  PRACTICE_HOURS,
                  "practice_hours",
                  THEORY_HOURS,
                  "theory_hours",
                  ENABLED,
                  ENABLED);
          default -> Map.of("status", "status");
        };
    require(
        !d.isEmpty() && fields.keySet().containsAll(d.keySet()), 422, "Campo de edición inválido.");
    require(!d.containsKey(ENABLED) || d.get(ENABLED) instanceof Boolean, 422, "Estado inválido.");
    if (type.equals(USERS) && Boolean.FALSE.equals(d.get(ENABLED))) {
      require(
          !old.get("role").equals(ADMIN)
              || s.yes(
                  "select exists(select from app_user where role='ADMIN' and enabled and id<>?)",
                  id),
          409,
          "Se necesita al menos un administrador activo.");
      require(
          !s.yes(
              "select exists(select from booking where student_id=? and status='BOOKED') or"
                  + " exists(select from calendar_event where instructor_id=? and kind"
                  + " in('PRACTICE','THEORY') and status='PLANNED')",
              id,
              id),
          409,
          "Hay clases pendientes.");
      s.db.update(
          "update auth_session set revoked_at=now() where user_id=? and revoked_at is null", id);
    }
    if (type.equals(COURSES) && (d.containsKey(PRACTICE_HOURS) || d.containsKey(THEORY_HOURS)))
      require(
          !s.yes("select exists(select from enrollment where course_id=?)", id),
          409,
          "Los objetivos están congelados.");
    if (d.containsKey(ODOMETER_KM))
      require(
          number(d, ODOMETER_KM) >= (int) old.get("odometer_km"),
          422,
          "El kilometraje debe aumentar.");
    if (type.equals(ENROLLMENTS))
      require(
          "WITHDRAWN".equals(d.get("status"))
              && !s.yes(
                  "select exists(select from booking where enrollment_id=? and status='BOOKED')",
                  id),
          409,
          "Resuelve las reservas antes de retirar.");
    var set = new ArrayList<String>();
    var args = new ArrayList<Object>();
    d.forEach(
        (k, v) -> {
          set.add(fields.get(k) + "=?");
          args.add(normalized(d, k, v));
        });
    if (old.containsKey("version")) set.add("version=version+1");
    args.add(id);
    s.db.update(
        "update " + tables.get(type) + " set " + String.join(",", set) + BY_ID, args.toArray());
    s.audit("UPDATED", type, id);
    return get(type, id);
  }

  private Object normalized(Map<String, Object> data, String key, Object value) {
    return switch (key) {
      case EMAIL -> field(data, key).toLowerCase(Locale.ROOT);
      case PLATE -> field(data, key).toUpperCase(Locale.ROOT);
      default -> value;
    };
  }
}
