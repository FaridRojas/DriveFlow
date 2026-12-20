package co.driveflow.identity;

import com.nimbusds.jose.jwk.source.ImmutableSecret;
import java.security.*;
import java.util.UUID;
import javax.crypto.SecretKey;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.context.annotation.*;
import org.springframework.jdbc.core.simple.JdbcClient;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.argon2.Argon2PasswordEncoder;
import org.springframework.security.oauth2.core.*;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.csrf.*;

@Configuration
public class Security {
  static final SecureRandom RANDOM = new SecureRandom();

  @Bean
  Argon2PasswordEncoder passwords() {
    return new Argon2PasswordEncoder(16, 32, 1, 19456, 2);
  }

  @Bean
  SecretKey signingKey() {
    byte[] b = new byte[32];
    RANDOM.nextBytes(b);
    return new SecretKeySpec(b, "HmacSHA256");
  }

  @Bean
  JwtEncoder encoder(SecretKey key) {
    return new NimbusJwtEncoder(new ImmutableSecret<>(key));
  }

  @Bean
  JwtDecoder decoder(SecretKey key, JdbcClient db) {
    var decoder = NimbusJwtDecoder.withSecretKey(key).macAlgorithm(MacAlgorithm.HS256).build();
    OAuth2TokenValidator<Jwt> live =
        jwt -> {
          var valid =
              jwt.getAudience().contains("driveflow-web")
                  && db.sql(
                          """
                          select exists(select from auth_session s join app_user u on u.id=s.user_id
                          where s.id=? and u.id=? and u.enabled and s.revoked_at is null and s.expires_at>now())
                          """)
                      .params(
                          UUID.fromString(jwt.getClaimAsString("sid")),
                          UUID.fromString(jwt.getSubject()))
                      .query(Boolean.class)
                      .single();
          return valid
              ? OAuth2TokenValidatorResult.success()
              : OAuth2TokenValidatorResult.failure(new OAuth2Error("invalid_token"));
        };
    decoder.setJwtValidator(
        new DelegatingOAuth2TokenValidator<>(
            JwtValidators.createDefaultWithIssuer("driveflow"), live));
    return decoder;
  }

  @Bean
  SecurityFilterChain chain(HttpSecurity http) throws Exception {
    var csrf = new CookieCsrfTokenRepository();
    csrf.setCookieCustomizer(c -> c.sameSite("Strict").secure(true).httpOnly(true));
    return http.sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
        .csrf(
            c ->
                c.csrfTokenRepository(csrf)
                    .requireCsrfProtectionMatcher(
                        r ->
                            r.getMethod().equals("POST")
                                && r.getRequestURI().startsWith("/api/v1/auth/")))
        .authorizeHttpRequests(
            a ->
                a.requestMatchers("/api/v1/auth/**", "/actuator/health", "/ws")
                    .permitAll()
                    .requestMatchers("/api/**")
                    .authenticated()
                    .anyRequest()
                    .permitAll())
        .oauth2ResourceServer(o -> o.jwt(j -> {}))
        .build();
  }
}
