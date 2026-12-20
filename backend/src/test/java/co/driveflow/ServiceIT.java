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
        for (String test :
            List.of("test-race.mjs", "test-service.mjs", "test-catalog.mjs", "test-live.mjs")) {
          var command = new ProcessBuilder("node", "../infra/" + test).inheritIO();
          command.environment().put("DF_ORIGIN", "http://127.0.0.1:" + port);
          command.environment().put("DF_DEMO_PASSWORD", password);
          assertEquals(0, command.start().waitFor(), test);
        }
        var db = app.getBean(JdbcTemplate.class);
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
}
