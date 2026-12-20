package co.driveflow;

import static org.junit.jupiter.api.Assertions.*;

import co.driveflow.identity.Actor;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.web.server.ResponseStatusException;

class RuleTests {
  @Test
  void adminIsExplicit() {
    assertTrue(new Actor(UUID.randomUUID(), "ADMIN").admin());
    assertFalse(new Actor(UUID.randomUUID(), "STUDENT").admin());
  }

  @Test
  void otherRoleRejected() {
    var a = new Actor(UUID.randomUUID(), "INSTRUCTOR");
    assertEquals(
        403,
        assertThrows(ResponseStatusException.class, () -> a.only("ADMIN")).getStatusCode().value());
  }

  @Test
  void exactBogotaBoundaries() {
    var clock =
        java.time.Clock.fixed(
            java.time.Instant.parse("2026-07-01T13:00:00Z"), java.time.ZoneId.of("America/Bogota"));
    var now = clock.instant();
    assertTrue(co.driveflow.scheduling.Rules.bookable(now.plusSeconds(7200), now));
    assertFalse(co.driveflow.scheduling.Rules.bookable(now.plusSeconds(7199), now));
    assertTrue(co.driveflow.scheduling.Rules.bookable(now.plusSeconds(30 * 86400), now));
    assertFalse(co.driveflow.scheduling.Rules.bookable(now.plusSeconds(30 * 86400 + 1), now));
    assertTrue(co.driveflow.scheduling.Rules.changeable(now.plusSeconds(43200), now, false));
    assertFalse(co.driveflow.scheduling.Rules.changeable(now.plusSeconds(43140), now, false));
    assertTrue(co.driveflow.scheduling.Rules.changeable(now.plusSeconds(43140), now, true));
    assertFalse(co.driveflow.scheduling.Rules.changeable(now, now, true));
  }
}
