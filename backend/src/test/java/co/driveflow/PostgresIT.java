package co.driveflow;

import static org.junit.jupiter.api.Assertions.*;

import java.nio.file.*;
import java.sql.*;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.testcontainers.postgresql.PostgreSQLContainer;
import org.testcontainers.utility.DockerImageName;

@EnabledIfEnvironmentVariable(named = "DF_TESTCONTAINERS", matches = "true")
class PostgresIT {
  @Test
  void migrationAndConflict() throws Exception {
    var image =
        DockerImageName.parse(
                "postgres@sha256:742f40ea20b9ff2ff31db5458d127452988a2164df9e17441e191f3b72252193")
            .asCompatibleSubstituteFor("postgres");
    try (var pg = new PostgreSQLContainer(image)) {
      pg.start();
      var fly =
          Flyway.configure().dataSource(pg.getJdbcUrl(), pg.getUsername(), pg.getPassword()).load();
      assertTrue(fly.migrate().success);
      assertEquals(0, fly.migrate().migrationsExecuted);
      fly.validate();
      try (var a =
              DriverManager.getConnection(pg.getJdbcUrl(), pg.getUsername(), pg.getPassword());
          var b =
              DriverManager.getConnection(pg.getJdbcUrl(), pg.getUsername(), pg.getPassword())) {
        try (var st = a.createStatement()) {
          st.execute(Files.readString(Path.of("../db/comprobar.sql")));
        }
        var st = a.createStatement();
        st.execute(
            "insert into app_user(email,display_name,password_hash,role)"
                + " values('test@example.invalid','Prueba','disabled','ADMIN')");
        st.execute(
            "insert into vehicle(plate,model,transmission) values('BD11','Prueba','MANUAL')");
        String block =
            "insert into calendar_event(kind,vehicle_id,starts_at,ends_at,created_by) select"
                + " 'VEHICLE_BLOCK',v.id,'2030-01-01 08:00-05','2030-01-01 09:00-05',u.id from"
                + " vehicle v cross join app_user u";
        a.setAutoCommit(false);
        st.execute(block);
        var pending =
            java.util.concurrent.CompletableFuture.supplyAsync(
                () -> {
                  try (var sb = b.createStatement()) {
                    sb.execute(block);
                    return "unexpected";
                  } catch (SQLException ex) {
                    return ex.getSQLState();
                  }
                });
        a.commit();
        assertEquals("23P01", pending.get(15, java.util.concurrent.TimeUnit.SECONDS));
        var result = st.executeQuery("select count(*) from calendar_event");
        result.next();
        assertEquals(1, result.getInt(1));
      }
    }
  }
}
