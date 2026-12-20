package co.driveflow.academy;

import co.driveflow.shared.Store;
import java.util.UUID;
import org.springframework.boot.*;
import org.springframework.context.annotation.Profile;
import org.springframework.core.annotation.Order;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
@Profile("demo")
@Order(20)
public class Scenarios implements ApplicationRunner {
  final Store s;

  public Scenarios(Store s) {
    this.s = s;
  }

  @Transactional
  public void run(ApplicationArguments args) {
    s.lock();
    if (s.yes("select exists(select from course where code='SIM-1H')")) return;
    UUID admin = s.id("select id from app_user where email='admin@example.invalid'");
    UUID course =
        s.id(
            "insert into course(code,name,practice_hours,theory_hours,fee_cop)"
                + " values('SIM-1H','Refuerzo de estacionamiento',1,0,95000) returning id");
    UUID instructor = s.id("select id from app_user where email='docente-2@example.invalid'");
    UUID vehicle = s.id("select id from vehicle where plate='DEMO02'");
    for (int n : new int[] {18, 19}) {
      UUID student =
          s.id("select id from app_user where email=?", "alumno-" + n + "@example.invalid");
      UUID enrollment =
          s.id(
              "insert into enrollment(student_id,course_id,fee_cop,status) values(?,?,95000,?)"
                  + " returning id",
              student,
              course,
              n == 18 ? "ACTIVE" : "COMPLETED");
      UUID event =
          s.id(
              """
              insert into calendar_event(kind,course_id,instructor_id,vehicle_id,starts_at,ends_at,created_by,status)
              select 'PRACTICE',?,?,?,t,t+interval '1h',?,? from
              (select (((now() at time zone 'America/Bogota')::date + ?::int) + time '15:00') at time zone 'America/Bogota' t) x returning id
              """,
              course,
              instructor,
              vehicle,
              admin,
              n == 18 ? "PLANNED" : "FINISHED",
              n == 18 ? 5 : -4);
      UUID booking =
          s.id(
              """
              insert into booking(event_id,enrollment_id,student_id,course_id,starts_at,ends_at,capacity,seat,status,created_by)
              select id,?,?,course_id,starts_at,ends_at,capacity,1,?,? from calendar_event where id=? returning id
              """,
              enrollment,
              student,
              n == 18 ? "BOOKED" : "ATTENDED",
              admin,
              event);
      if (n == 19) {
        s.db.update(
            "insert into evaluation(booking_id,comments) values(?,'Buena observación durante la"
                + " maniobra.')",
            booking);
        for (String skill : new String[] {"PARKING", "SIGNALS", "CONTROL", "SLOPES", "OBSERVATION"})
          s.db.update("insert into skill_score values(?,?,4)", booking, skill);
      }
    }
    s.db.update(
        """
        insert into calendar_event(kind,vehicle_id,starts_at,ends_at,note,created_by)
        select 'VEHICLE_BLOCK',?,d,d+interval '45 min','Revisión de demostración',?
        from (select (((now() at time zone 'America/Bogota')::date+2)+time '13:30') at time zone 'America/Bogota' d) x
        """,
        vehicle,
        admin);
    s.db.update(
        """
        with learner as (select e.* from enrollment e join app_user u on u.id=e.student_id join course c on c.id=e.course_id where u.email='alumno-7@example.invalid' and c.code='B1' and e.status='ACTIVE'),
        past as (insert into calendar_event(kind,course_id,instructor_id,vehicle_id,starts_at,ends_at,created_by)
          select 'PRACTICE',course_id,?,?,date_trunc('hour',now())-interval '26 hours',date_trunc('hour',now())-interval '25 hours',? from learner returning *)
        insert into booking(event_id,enrollment_id,student_id,course_id,starts_at,ends_at,capacity,seat,created_by)
        select p.id,l.id,l.student_id,l.course_id,p.starts_at,p.ends_at,1,1,? from past p cross join learner l
        """,
        instructor,
        vehicle,
        admin,
        admin);
    var w =
        s.one(
            "select * from work_window where instructor_id=? and starts_at>now()+interval '7 days'"
                + " order by starts_at limit 1",
            instructor);
    s.db.update("update work_window set ends_at=starts_at+interval '4h' where id=?", w.get("id"));
    s.db.update(
        "insert into work_window(instructor_id,starts_at,ends_at) select instructor_id,ends_at,?"
            + " from work_window where id=?",
        w.get("ends_at"),
        w.get("id"));
  }
}
