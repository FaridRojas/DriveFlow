package co.driveflow.shared;

import static co.driveflow.shared.ApiError.require;

import co.driveflow.identity.Actor;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;
import org.springframework.web.context.request.RequestAttributes;
import org.springframework.web.context.request.RequestContextHolder;

@Component
public class Store {
  private final org.springframework.context.ApplicationEventPublisher events;
  public final JdbcTemplate db;

  public Store(JdbcTemplate db, org.springframework.context.ApplicationEventPublisher events) {
    this.db = db;
    this.events = events;
  }

  public List<Map<String, Object>> rows(String sql, Object... args) {
    return db.queryForList(sql, args);
  }

  public Map<String, Object> one(String sql, Object... args) {
    var r = rows(sql, args);
    require(!r.isEmpty(), 404, "Registro no disponible.");
    return r.getFirst();
  }

  public UUID id(String sql, Object... args) {
    return db.queryForObject(sql, UUID.class, args);
  }

  public boolean yes(String sql, Object... args) {
    return Boolean.TRUE.equals(db.queryForObject(sql, Boolean.class, args));
  }

  public Object page(String query, String order, List<Object> params, int page, int size) {
    require(page >= 0 && size >= 1 && size <= 100, 422, "Paginación inválida.");
    List<Object> args = new ArrayList<>(params);
    args.add(size);
    args.add((long) page * size);
    var items =
        rows(
            "select q.*,count(*) over() as df_count from ("
                + query
                + ") q order by "
                + order
                + " limit ? offset ?",
            args.toArray());
    long total = 0;
    if (!items.isEmpty()) total = ((Number) items.getFirst().get("df_count")).longValue();
    else if (page > 0)
      total =
          db.queryForObject("select count(*) from (" + query + ") q", Long.class, params.toArray());
    items.forEach(r -> r.remove("df_count"));
    return Map.of(
        "page",
        page,
        "size",
        size,
        "total",
        total,
        "items",
        items,
        "serverTime",
        java.time.Instant.now());
  }

  public void lock() {
    db.queryForList("select pg_advisory_xact_lock(31719001)");
  }

  public void inboxChanged(UUID recipient) {
    events.publishEvent(new co.driveflow.messaging.Live.Invalidation("inbox", recipient));
  }

  public void audit(String action, String type, UUID object) {
    auditSeries(action, type, List.of(object));
  }

  public void auditSeries(String action, String type, List<UUID> objects) {
    objects.forEach(object -> recordChange(action, type, object));
    events.publishEvent(new co.driveflow.messaging.Live.Invalidation(action, null));
  }

  public void recordChange(String action, String type, UUID object) {
    var request = RequestContextHolder.currentRequestAttributes();
    UUID key =
        UUID.fromString(
            (String) request.getAttribute("df.requestId", RequestAttributes.SCOPE_REQUEST));
    db.update(
        "insert into audit_event(actor_id,action,object_type,object_id,request_id)"
            + " values(?,?,?,?,?)",
        Actor.get().id(),
        action,
        type,
        object,
        key);
  }
}
