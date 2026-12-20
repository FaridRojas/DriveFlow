package co.driveflow.messaging;

import co.driveflow.identity.Actor;
import co.driveflow.shared.Store;
import java.util.*;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/notifications")
public class Inbox {
  final Store s;

  public Inbox(Store s) {
    this.s = s;
  }

  @GetMapping
  public Object inbox() {
    return s.rows(
        "select id,booking_id as \"bookingId\",kind,created_at as \"createdAt\",read_at as"
            + " \"readAt\" from notification where user_id=? order by created_at desc,id",
        Actor.get().id());
  }

  @PatchMapping("/{id}")
  public Object read(@PathVariable UUID id) {
    return s.one(
        "update notification set read_at=coalesce(read_at,now()) where id=? and user_id=? returning"
            + " id,read_at as \"readAt\"",
        id,
        Actor.get().id());
  }

  @Scheduled(fixedDelay = 60000)
  public void remind() {
    s.db.update(
        "insert into notification(user_id,booking_id,kind) select student_id,id,'REMINDER' from"
            + " booking where status='BOOKED' and starts_at between now() and now()+interval '60"
            + " minutes' on conflict do nothing");
  }
}
