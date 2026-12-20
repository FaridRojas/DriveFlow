package co.driveflow.identity;

import static co.driveflow.shared.ApiError.require;

import jakarta.servlet.http.*;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.time.*;
import java.util.*;
import org.springframework.http.*;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.crypto.argon2.Argon2PasswordEncoder;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
public class Auth {
  private final JdbcClient db;
  private final Argon2PasswordEncoder hash;
  private final JwtEncoder encoder;
  private final Clock clock;
  private final String dummy;

  public Auth(
      JdbcClient db,
      Argon2PasswordEncoder hash,
      JwtEncoder encoder,
      Clock clock,
      AttemptLimiter limiter) {
    this.limiter = limiter;
    this.db = db;
    this.hash = hash;
    this.encoder = encoder;
    this.clock = clock;
    dummy = hash.encode(UUID.randomUUID().toString());
  }

  public record Login(String email, String password) {}

  record User(UUID id, String email, String displayName, String role, String passwordHash) {}

  @GetMapping("/auth/csrf")
  Map<String, String> csrf(CsrfToken token) {
    return Map.of("token", token.getToken());
  }

  @Transactional
  @PostMapping("/auth/login")
  Map<String, Object> login(
      @RequestBody Login input, HttpServletResponse response, HttpServletRequest request) {
    String email = Objects.toString(input.email(), "").trim().toLowerCase(Locale.ROOT);
    require(
        email.length() <= 254 && input.password() != null && input.password().length() <= 256,
        401,
        "Acceso inválido.");
    limiter.check(email, request.getRemoteAddr());
    var user =
        db.sql(
                "select id,email,display_name,role,password_hash from app_user where enabled and"
                    + " email=?")
            .param(email)
            .query(User.class)
            .optional();
    boolean matches = hash.matches(input.password(), user.map(User::passwordHash).orElse(dummy));
    require(matches && user.isPresent(), 401, "Acceso inválido.");
    String token = opaque();
    UUID sid =
        db.sql(
                "insert into auth_session(user_id,refresh_digest,expires_at)"
                    + " values(?,?,now()+interval '7 days') returning id")
            .params(user.get().id(), digest(token))
            .query(UUID.class)
            .single();
    return grant(sid, user.get(), token, response);
  }

  private final AttemptLimiter limiter;

  static String opaque() {
    byte[] b = new byte[32];
    Security.RANDOM.nextBytes(b);
    return Base64.getUrlEncoder().withoutPadding().encodeToString(b);
  }

  static byte[] digest(String s) {
    try {
      return MessageDigest.getInstance("SHA-256").digest(s.getBytes(StandardCharsets.UTF_8));
    } catch (NoSuchAlgorithmException ex) {
      throw new IllegalStateException(ex);
    }
  }

  void cookie(HttpServletResponse response, String token, long seconds) {
    response.addHeader(
        "Set-Cookie",
        ResponseCookie.from("df_refresh", token)
            .httpOnly(true)
            .secure(true)
            .sameSite("Strict")
            .path("/api/v1/auth")
            .maxAge(seconds)
            .build()
            .toString());
  }

  Map<String, Object> grant(UUID sid, User u, String refresh, HttpServletResponse response) {
    Instant now = clock.instant();
    var claims =
        JwtClaimsSet.builder()
            .issuer("driveflow")
            .audience(List.of("driveflow-web"))
            .subject(u.id().toString())
            .issuedAt(now)
            .expiresAt(now.plusSeconds(600))
            .claim("role", u.role())
            .claim("sid", sid.toString())
            .build();
    cookie(response, refresh, 604800);
    return Map.of(
        "accessToken",
        encoder
            .encode(JwtEncoderParameters.from(JwsHeader.with(MacAlgorithm.HS256).build(), claims))
            .getTokenValue(),
        "role",
        u.role(),
        "displayName",
        u.displayName(),
        "id",
        u.id());
  }

  @Transactional(noRollbackFor = org.springframework.web.server.ResponseStatusException.class)
  @PostMapping("/auth/refresh")
  Map<String, Object> refresh(
      @CookieValue(name = "df_refresh", defaultValue = "") String old,
      HttpServletResponse response) {
    var d = digest(old);
    var sid =
        db.sql(
                "select id from auth_session where refresh_digest=? and revoked_at is null and"
                    + " expires_at>now() for update")
            .param(d)
            .query(UUID.class)
            .optional();
    if (sid.isEmpty()) {
      db.sql(
              "update auth_session set revoked_at=now() where id in(select session_id from"
                  + " used_refresh where digest=?) and revoked_at is null")
          .param(d)
          .update();
      require(false, 401, "Sesión caducada.");
    }
    User u =
        db.sql(
                "select u.id,u.email,u.display_name,u.role,u.password_hash from app_user u join"
                    + " auth_session s on u.id=s.user_id where s.id=? and u.enabled")
            .param(sid.get())
            .query(User.class)
            .optional()
            .orElseThrow(
                () ->
                    new org.springframework.web.server.ResponseStatusException(
                        HttpStatus.UNAUTHORIZED));
    String next = opaque();
    db.sql("insert into used_refresh values(?,?)").params(d, sid.get()).update();
    db.sql("update auth_session set refresh_digest=? where id=?")
        .params(digest(next), sid.get())
        .update();
    return grant(sid.get(), u, next, response);
  }

  @Transactional
  @PostMapping("/auth/logout")
  @ResponseStatus(HttpStatus.NO_CONTENT)
  void logout(
      @CookieValue(name = "df_refresh", defaultValue = "") String token,
      HttpServletResponse response) {
    db.sql("update auth_session set revoked_at=now() where refresh_digest=?")
        .param(digest(token))
        .update();
    cookie(response, "", 0);
  }

  @GetMapping("/me")
  Map<String, Object> me() {
    return db.sql("select id,email,display_name as \"displayName\",role from app_user where id=?")
        .param(Actor.get().id())
        .query()
        .singleRow();
  }
}
