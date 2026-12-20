package co.driveflow;

import static org.junit.jupiter.api.Assertions.*;

import java.util.*;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.boot.builder.SpringApplicationBuilder;
import org.springframework.boot.web.server.context.WebServerApplicationContext;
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
      }
    }
  }
}
