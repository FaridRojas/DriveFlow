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
  final Store s;
  final Argon2PasswordEncoder hash;

  public Catalogs(Store s, Argon2PasswordEncoder hash) {
    this.s = s;
    this.hash = hash;
  }

  static final Map<String, String> tables =
      Map.of(
          "users",
          "app_user",
          "courses",
          "course",
          "vehicles",
          "vehicle",
          "enrollments",
          "enrollment");
  static final Map<String, String> columns =
      Map.of(
          "users",
          "id,email,display_name,role,enabled,version",
          "courses",
          "id,code,name,practice_hours,theory_hours,fee_cop,enabled",
          "vehicles",
          "id,plate,model,transmission,odometer_km,enabled,version",
          "enrollments",
          "id,student_id,course_id,fee_cop,status,version");

  @GetMapping("/{type:users|courses|vehicles|enrollments}")
  public Object list(
      @PathVariable String type,
      @RequestParam(defaultValue = "0") int page,
      @RequestParam(defaultValue = "50") int size) {
    Actor.get().only("ADMIN");
    require(page >= 0 && size >= 1 && size <= 100, 422, "Paginación inválida.");
    String table = tables.get(type);
    return Map.of(
        "items",
        s.rows(
            "select " + columns.get(type) + " from " + table + " order by id limit ? offset ?",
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
    Actor.get().only("ADMIN");
    return s.one("select " + columns.get(type) + " from " + tables.get(type) + " where id=?", id);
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
    Actor.get().only("ADMIN");
    s.lock();
    UUID id;
    Set<String> allowed =
        switch (type) {
          case "users" -> Set.of("email", "displayName", "password", "role");
          case "vehicles" -> Set.of("plate", "model", "transmission", "odometerKm");
          case "courses" -> Set.of("code", "name", "practiceHours", "theoryHours", "feeCop");
          default -> Set.of("studentId", "courseId");
        };
    require(allowed.equals(d.keySet()), 422, "Revisa los campos del formulario.");
    switch (type) {
      case "users" -> {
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
                field(d, "email").toLowerCase(Locale.ROOT),
                field(d, "displayName"),
                hash.encode(password),
                role);
        if (role.equals("STUDENT")) s.db.update("insert into student(user_id) values(?)", id);
        if (role.equals("INSTRUCTOR")) s.db.update("insert into instructor(user_id) values(?)", id);
      }
      case "courses" ->
          id =
              s.id(
                  "insert into course(code,name,practice_hours,theory_hours,fee_cop)"
                      + " values(?,?,?,?,?) returning id",
                  field(d, "code"),
                  field(d, "name"),
                  number(d, "practiceHours"),
                  number(d, "theoryHours"),
                  number(d, "feeCop"));
      case "vehicles" ->
          id =
              s.id(
                  "insert into vehicle(plate,model,transmission,odometer_km) values(?,?,?,?)"
                      + " returning id",
                  field(d, "plate").toUpperCase(Locale.ROOT),
                  field(d, "model"),
                  field(d, "transmission"),
                  number(d, "odometerKm"));
      default -> {
        UUID student = UUID.fromString(field(d, "studentId")),
            course = UUID.fromString(field(d, "courseId"));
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
    s.audit("CREATED", type, id, UUID.randomUUID());
    return get(type, id);
  }

  @Transactional
  @PatchMapping("/{type:users|courses|vehicles|enrollments}/{id}")
  public Object edit(
      @PathVariable String type, @PathVariable UUID id, @RequestBody Map<String, Object> d) {
    Actor.get().only("ADMIN");
    s.lock();
    var old =
        s.one("select " + columns.get(type) + " from " + tables.get(type) + " where id=?", id);
    var fields =
        switch (type) {
          case "users" ->
              Map.of("displayName", "display_name", "enabled", "enabled", "email", "email");
          case "vehicles" ->
              Map.of(
                  "model",
                  "model",
                  "odometerKm",
                  "odometer_km",
                  "enabled",
                  "enabled",
                  "plate",
                  "plate",
                  "transmission",
                  "transmission");
          case "courses" ->
              Map.of(
                  "name",
                  "name",
                  "feeCop",
                  "fee_cop",
                  "practiceHours",
                  "practice_hours",
                  "theoryHours",
                  "theory_hours",
                  "enabled",
                  "enabled");
          default -> Map.of("status", "status");
        };
    require(
        !d.isEmpty() && fields.keySet().containsAll(d.keySet()), 422, "Campo de edición inválido.");
    if (type.equals("users") && Boolean.FALSE.equals(d.get("enabled"))) {
      require(
          !old.get("role").equals("ADMIN")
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
    if (type.equals("courses") && (d.containsKey("practiceHours") || d.containsKey("theoryHours")))
      require(
          !s.yes("select exists(select from enrollment where course_id=?)", id),
          409,
          "Los objetivos están congelados.");
    if (d.containsKey("odometerKm"))
      require(
          number(d, "odometerKm") >= (int) old.get("odometer_km"),
          422,
          "El kilometraje debe aumentar.");
    if (type.equals("enrollments"))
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
          args.add(
              k.equals("email")
                  ? field(d, k).toLowerCase(Locale.ROOT)
                  : k.equals("plate") ? field(d, k).toUpperCase(Locale.ROOT) : v);
        });
    if (old.containsKey("version")) set.add("version=version+1");
    args.add(id);
    s.db.update(
        "update " + tables.get(type) + " set " + String.join(",", set) + " where id=?",
        args.toArray());
    s.audit("UPDATED", type, id, UUID.randomUUID());
    return get(type, id);
  }
}
