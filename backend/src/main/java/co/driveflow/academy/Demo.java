package co.driveflow.academy;

import java.util.*;
import org.springframework.boot.*;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.crypto.argon2.Argon2PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@Profile("demo")
@org.springframework.core.annotation.Order(10)
public class Demo implements ApplicationRunner {
  @org.springframework.beans.factory.annotation.Value("${df.demo.password}")
  String demoPassword;

  final JdbcClient db;
  final Argon2PasswordEncoder hash;

  public Demo(JdbcClient db, Argon2PasswordEncoder hash) {
    this.db = db;
    this.hash = hash;
  }

  UUID user(String name, String role, String password) {
    UUID id =
        db.sql(
                "insert into app_user(email,display_name,password_hash,role) values(?,?,?,?)"
                    + " returning id")
            .params(name + "@example.invalid", name.replace('-', ' '), hash.encode(password), role)
            .query(UUID.class)
            .single();
    if (role.equals("STUDENT")) db.sql("insert into student(user_id) values(?)").param(id).update();
    if (role.equals("INSTRUCTOR"))
      db.sql("insert into instructor(user_id) values(?)").param(id).update();
    return id;
  }

  @Transactional
  public void run(ApplicationArguments args) {
    if (db.sql("select exists(select from app_user)").query(Boolean.class).single()) return;
    String password = demoPassword;
    UUID admin = user("admin", "ADMIN", password);
    UUID course =
        db.sql(
                "insert into course(code,name,practice_hours,theory_hours,fee_cop)"
                    + " values('B1','Conducción particular',10,4,950000) returning id")
            .query(UUID.class)
            .single();
    db.sql(
            "insert into course(code,name,practice_hours,theory_hours,fee_cop) values('A2','Curso"
                + " de motocicleta',8,2,690000)")
        .update();
    UUID teacher = null;
    for (int n = 1; n <= 3; n++) {
      UUID id = user("docente-" + n, "INSTRUCTOR", password);
      if (n == 1) teacher = id;
      db.sql(
              """
              insert into work_window(instructor_id,starts_at,ends_at)
              select ?, (d+interval '8h') at time zone 'America/Bogota',(d+interval '17h') at time zone 'America/Bogota'
              from generate_series((now() at time zone 'America/Bogota')::date::timestamp,
              (now() at time zone 'America/Bogota')::date+interval '30 days',interval '1 day') d
              """)
          .param(id)
          .update();
    }
    db.sql(
            "insert into vehicle(plate,model,transmission) values('DEMO01','Compacto"
                + " coral','AUTOMATIC'),('DEMO02','Sedán azul','MANUAL'),('DEMO03','Sedán"
                + " plata','MANUAL')")
        .update();
    UUID theory =
        db.sql(
                """
                insert into calendar_event(kind,course_id,instructor_id,starts_at,ends_at,capacity,created_by)
                select 'THEORY',?,?,d,d+interval '1h',2,? from (select (((now() at time zone 'America/Bogota')::date + 2)+time '10:00') at time zone 'America/Bogota' d) x returning id
                """)
            .params(course, teacher, admin)
            .query(UUID.class)
            .single();
    for (int n = 1; n <= 21; n++) {
      UUID id = user("alumno-" + n, "STUDENT", password);
      if (n == 21) break;
      UUID en =
          db.sql(
                  "insert into enrollment(student_id,course_id,fee_cop) values(?,?,950000)"
                      + " returning id")
              .params(id, course)
              .query(UUID.class)
              .single();
      if (n == 20 || n == 1) {
        UUID ev = theory;
        if (n == 1)
          ev =
              db.sql(
                      """
                      insert into calendar_event(kind,course_id,instructor_id,vehicle_id,starts_at,ends_at,created_by)
                      select 'PRACTICE',?,?,id,date_trunc('hour',now())-interval '3h',date_trunc('hour',now())-interval '2h',?
                      from vehicle where plate='DEMO01' returning id
                      """)
                  .params(course, teacher, admin)
                  .query(UUID.class)
                  .single();
        db.sql(
                """
                insert into booking(event_id,enrollment_id,student_id,course_id,starts_at,ends_at,capacity,seat,created_by)
                select id,?,?,course_id,starts_at,ends_at,capacity,1,? from calendar_event where id=?
                """)
            .params(en, id, admin, ev)
            .update();
      }
    }
  }
}
