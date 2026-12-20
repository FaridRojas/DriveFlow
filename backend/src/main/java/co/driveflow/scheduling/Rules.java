package co.driveflow.scheduling;

import java.time.*;

public final class Rules {
  private Rules() {}

  public static boolean bookable(Instant start, Instant now) {
    return !start.isBefore(now.plus(Duration.ofHours(2)))
        && !start.isAfter(now.plus(Duration.ofDays(30)));
  }

  public static boolean changeable(Instant start, Instant now, boolean admin) {
    return start.isAfter(now) && (admin || !start.isBefore(now.plus(Duration.ofHours(12))));
  }
}
