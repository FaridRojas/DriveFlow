package co.driveflow.identity;

import jakarta.servlet.*;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.net.URI;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

@Component
public class OriginFilter extends OncePerRequestFilter {
  @Override
  protected void doFilterInternal(
      HttpServletRequest req, HttpServletResponse res, FilterChain chain)
      throws ServletException, IOException {
    String origin = req.getHeader("Origin");
    if (req.getMethod().equals("POST")
        && req.getRequestURI().startsWith("/api/v1/auth/")
        && origin != null) {
      URI target = URI.create(req.getRequestURL().toString());
      if (!origin.equals(target.getScheme() + "://" + target.getRawAuthority())) {
        res.sendError(403);
        return;
      }
    }
    chain.doFilter(req, res);
  }
}
