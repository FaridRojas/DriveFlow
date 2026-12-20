package co.driveflow.messaging;

import co.driveflow.identity.Actor;
import co.driveflow.shared.Store;
import java.util.*;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.transaction.annotation.Transactional;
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

  @Transactional
  @PatchMapping("/{id}")
  public Object read(@PathVariable UUID id) {
    var user = Actor.get().id();
    var changes =
        s.rows(
            "update notification set read_at=now() where id=? and user_id=? and read_at is null"
                + " returning id",
            id,
            user);
    if (!changes.isEmpty()) {
      s.recordChange("READ", "notification", id);
      s.inboxChanged(user);
    }
    return s.one(
        "select id,read_at as \"readAt\" from notification where id=? and user_id=?", id, user);
  }

  @Transactional
  @Scheduled(fixedDelay = 60000)
  public void remind() {
    s
        .rows(
            """
            with sent as (insert into notification(user_id,booking_id,kind)
            select student_id,id,'REMINDER' from booking
            where status='BOOKED' and starts_at>now() and starts_at<=now()+interval '60 minutes'
            on conflict do nothing returning id,user_id
            ), logged as (
              insert into audit_event(action,object_type,object_id,request_id)
              select 'REMINDER','notification',id,gen_random_uuid() from sent
            ) select distinct user_id from sent
            """)
        .stream()
        .map(row -> (UUID) row.get("user_id"))
        .forEach(s::inboxChanged);
  }
}
