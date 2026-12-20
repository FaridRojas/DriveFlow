package co.driveflow.shared;

import static co.driveflow.shared.ApiError.require;

import co.driveflow.identity.Actor;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.*;
import org.springframework.stereotype.Component;
import tools.jackson.databind.ObjectMapper;

/** Call inside a transaction before touching schedule state. */
@Component
public class Commands {
  private final Store s;
  private final ObjectMapper json;

  public Commands(Store s, ObjectMapper json) {
    this.s = s;
    this.json = json;
  }

  public record Replay(UUID resource, Object body) {}

  public Replay begin(UUID key, String command) {
    s.lock();
    String fingerprint;
    try {
      fingerprint =
          HexFormat.of()
              .formatHex(
                  MessageDigest.getInstance("SHA-256")
                      .digest(command.getBytes(StandardCharsets.UTF_8)));
    } catch (java.security.NoSuchAlgorithmException e) {
      throw new IllegalStateException(e);
    }
    var actor = Actor.get().id();
    var previous =
        s.rows(
            "select fingerprint,resource_id,result::text as body from request_log where user_id=?"
                + " and request_key=?",
            actor,
            key);
    if (!previous.isEmpty()) {
      var p = previous.getFirst();
      require(
          fingerprint.equals(p.get("fingerprint")), 409, "La clave ya se usó para otra operación.");
      String body = (String) p.get("body");
      return new Replay(
          (UUID) p.get("resource_id"), body == null ? null : json.readValue(body, Object.class));
    }
    s.db.update(
        "insert into request_log(user_id,request_key,fingerprint) values(?,?,?)",
        actor,
        key,
        fingerprint);
    return null;
  }

  public void finish(UUID key, UUID resource, int status, Object result) {
    s.db.update(
        "update request_log set http_status=?,resource_id=?,result=?::jsonb where user_id=? and"
            + " request_key=?",
        status,
        resource,
        json.writeValueAsString(result),
        Actor.get().id(),
        key);
  }

  @org.springframework.scheduling.annotation.Scheduled(fixedDelay = 3600000)
  public void purge() {
    s.db.update("delete from request_log where created_at<now()-interval '24h'");
  }
}
