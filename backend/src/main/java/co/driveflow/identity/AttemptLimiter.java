package co.driveflow.identity;

import static co.driveflow.shared.ApiError.require;

import java.time.*;
import java.util.*;
import org.springframework.stereotype.Component;

@Component
class AttemptLimiter {
  private final Map<String, Integer> counts = new HashMap<>();
  private long minute;

  synchronized void check(String email, String ip) {
    long now = Instant.now().getEpochSecond() / 60;
    if (now != minute) {
      counts.clear();
      minute = now;
    }
    require(
        counts.merge("ip/" + ip, 1, Integer::sum) <= 120
            && counts.merge("user/" + email, 1, Integer::sum) <= 12,
        429,
        "Espera un minuto para volver a intentar.");
  }
}
