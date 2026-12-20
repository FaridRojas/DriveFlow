package co.driveflow;

import static org.junit.jupiter.api.Assertions.*;

import co.driveflow.messaging.Inbox;
import java.util.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.boot.builder.SpringApplicationBuilder;
import org.springframework.boot.web.server.context.WebServerApplicationContext;
import org.springframework.jdbc.core.JdbcTemplate;
import org.testcontainers.postgresql.PostgreSQLContainer;
import org.testcontainers.utility.DockerImageName;

@EnabledIfEnvironmentVariable(named = "DF_TESTCONTAINERS", matches = "true")
class ServiceIT {
  @Test
  void academyCommandsAgainstFreshPostgres() throws Exception {
    var image =
        DockerImageName.parse(
                "postgres@sha256:742f40ea20b9ff2ff31db5458d127452988a2164df9e17441e191f3b72252193")
            .asCompatibleSubstituteFor("postgres");
    try (var pg = new PostgreSQLContainer(image)) {
      pg.start();
      String password = UUID.randomUUID().toString();
      try (var app =
          new SpringApplicationBuilder(DriveFlow.class)
              .profiles("demo")
              .run(
                  "--server.port=0",
                  "--spring.datasource.url=" + pg.getJdbcUrl(),
                  "--spring.datasource.username=" + pg.getUsername(),
                  "--spring.datasource.password=" + pg.getPassword(),
                  "--df.demo.password=" + password)) {
        int port = ((WebServerApplicationContext) app).getWebServer().getPort();
        var db = app.getBean(JdbcTemplate.class);
        seedTheoryGroup(db);
        for (String test :
            List.of(
                "test-race.mjs",
                "test-service.mjs",
                "test-catalog.mjs",
                "test-live.mjs",
                "test-group.mjs")) {
          var command = new ProcessBuilder("node", "../infra/" + test).inheritIO();
          command.environment().put("DF_ORIGIN", "http://127.0.0.1:" + port);
          command.environment().put("DF_DEMO_PASSWORD", password);
          assertEquals(0, command.start().waitFor(), test);
        }
        db.update(
            """
            with lesson as (
              insert into calendar_event(kind,course_id,instructor_id,starts_at,ends_at,capacity,created_by)
              select 'THEORY',c.id,u.id,date_trunc('hour',now())+interval '1 hour',
                date_trunc('hour',now())+interval '2 hours',2,u.id
              from course c cross join app_user u where c.code='B1' and u.email='docente-3@example.invalid'
              returning *
            )
            insert into booking(event_id,enrollment_id,student_id,course_id,starts_at,ends_at,capacity,seat,created_by)
            select l.id,e.id,e.student_id,l.course_id,l.starts_at,l.ends_at,2,1,l.created_by
            from lesson l join enrollment e on l.course_id=e.course_id join app_user a on a.id=e.student_id
            where a.email='alumno-6@example.invalid'
            """);
        var inbox = app.getBean(Inbox.class);
        inbox.remind();
        inbox.remind();
        assertEquals(
            1,
            db.queryForObject(
                "select count(*) from notification where kind='REMINDER'", Integer.class));
      }
    }
  }

  private static void seedTheoryGroup(JdbcTemplate db) {
    assertEquals(
        10,
        db.update(
            """
            with teacher as (select id from app_user where email='docente-1@example.invalid'),
            shift as (
              insert into work_window(instructor_id,starts_at,ends_at)
              select id,'2020-01-08 08:00-05','2020-01-08 10:00-05' from teacher returning *
            ), lesson as (
              insert into calendar_event(id,kind,course_id,instructor_id,starts_at,ends_at,capacity,created_by)
              select '10000000-0000-4000-8000-000000001000','THEORY',course.id,s.instructor_id,
                s.starts_at,s.starts_at+interval '1h',10,s.instructor_id
              from shift s cross join course where course.code='B1' returning *
            )
            insert into booking(event_id,enrollment_id,student_id,course_id,starts_at,ends_at,capacity,seat,created_by)
            select l.id,e.id,e.student_id,e.course_id,l.starts_at,l.ends_at,10,row_number() over(order by a.email),l.created_by
            from lesson l join enrollment e using(course_id) join app_user a on a.id=e.student_id
            where e.status='ACTIVE' order by a.email limit 10
            """));
  }
}
