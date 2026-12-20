package co.driveflow.messaging;

import co.driveflow.identity.Actor;
import co.driveflow.shared.Store;
import java.time.*;
import java.util.*;
import java.util.concurrent.*;
import org.springframework.context.annotation.Configuration;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.socket.*;
import org.springframework.web.socket.config.annotation.*;
import org.springframework.web.socket.handler.ConcurrentWebSocketSessionDecorator;
import org.springframework.web.socket.handler.TextWebSocketHandler;

@Configuration
@EnableWebSocket
@RestController
public class Live extends TextWebSocketHandler implements WebSocketConfigurer {
  public record Invalidation(String action, UUID recipient) {}

  record Grant(UUID sid, UUID user, Instant until) {}

  record Client(WebSocketSession socket, Grant grant) {}

  final Map<String, Grant> tickets = new ConcurrentHashMap<>();
  final Map<String, Client> clients = new ConcurrentHashMap<>();
  final Store store;

  public Live(Store store) {
    this.store = store;
  }

  public void registerWebSocketHandlers(WebSocketHandlerRegistry registry) {
    registry.addHandler(this, "/ws");
  }

  @PostMapping("/api/v1/ws-ticket")
  public Object ticket() {
    var jwt = (Jwt) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
    String ticket = UUID.randomUUID().toString() + UUID.randomUUID();
    tickets.put(
        ticket,
        new Grant(
            UUID.fromString(jwt.getClaimAsString("sid")),
            Actor.get().id(),
            Instant.now().plusSeconds(30)));
    return Map.of("ticket", ticket);
  }

  public void afterConnectionEstablished(WebSocketSession socket) {
    clients.put(
        socket.getId(), new Client(socket, new Grant(null, null, Instant.now().plusSeconds(30))));
  }

  protected void handleTextMessage(WebSocketSession socket, TextMessage message) throws Exception {
    var grant = tickets.remove(message.getPayload());
    var client = clients.get(socket.getId());
    if (client == null
        || client.grant().sid() != null
        || grant == null
        || grant.until().isBefore(Instant.now())
        || !valid(grant)) {
      socket.close(CloseStatus.POLICY_VIOLATION);
      return;
    }
    clients.put(
        socket.getId(),
        new Client(
            new ConcurrentWebSocketSessionDecorator(socket, 3000, 65536),
            new Grant(grant.sid(), grant.user(), Instant.MAX)));
    send(clients.get(socket.getId()).socket(), "ready");
  }

  boolean valid(Grant grant) {
    return store.yes(
        "select exists(select from auth_session s join app_user u on u.id=s.user_id where s.id=?"
            + " and u.enabled and s.revoked_at is null and s.expires_at>now())",
        grant.sid());
  }

  void send(WebSocketSession ws, String text) throws Exception {
    if (ws.isOpen()) ws.sendMessage(new TextMessage(text));
  }

  public void afterConnectionClosed(WebSocketSession socket, CloseStatus status) {
    clients.remove(socket.getId());
  }

  @TransactionalEventListener
  public void committed(Invalidation changed) {
    update(changed);
  }

  @Scheduled(fixedDelay = 3000)
  public void expire() {
    tickets.values().removeIf(g -> g.until().isBefore(Instant.now()));
    update(null);
  }

  void update(Invalidation changed) {
    for (Client c : clients.values())
      try {
        Grant g = c.grant();
        if (g.until().isBefore(Instant.now()) || g.sid() != null && !valid(g)) {
          c.socket().close(CloseStatus.POLICY_VIOLATION);
          continue;
        }
        if (changed != null && g.sid() != null) {
          if (changed.recipient() == null) send(c.socket(), "agenda.changed");
          else if (changed.recipient().equals(g.user())) send(c.socket(), "inbox.changed");
        }
      } catch (Exception e) {
        clients.remove(c.socket().getId());
      }
  }
}
