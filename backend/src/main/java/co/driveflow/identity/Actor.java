package co.driveflow.identity;

import static co.driveflow.shared.ApiError.require;

import java.util.UUID;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;

public record Actor(UUID id, String role) {
  public static Actor get() {
    var j = (Jwt) SecurityContextHolder.getContext().getAuthentication().getPrincipal();
    return new Actor(UUID.fromString(j.getSubject()), j.getClaimAsString("role"));
  }

  public boolean admin() {
    return role.equals("ADMIN");
  }

  public void only(String required) {
    require(role.equals(required), 403, "Sin permiso para esta operación.");
  }
}
