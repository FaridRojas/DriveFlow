package co.driveflow;
import org.junit.jupiter.api.Test;
import java.util.UUID;
import co.driveflow.identity.Actor;
import org.springframework.web.server.ResponseStatusException;
import static org.junit.jupiter.api.Assertions.*;
class RuleTests {
    @Test void adminIsExplicit(){assertTrue(new Actor(UUID.randomUUID(),"ADMIN").admin());assertFalse(new Actor(UUID.randomUUID(),"STUDENT").admin());}
    @Test void otherRoleRejected(){var a=new Actor(UUID.randomUUID(),"INSTRUCTOR");assertEquals(403,assertThrows(ResponseStatusException.class,()->a.only("ADMIN")).getStatusCode().value());}
}
