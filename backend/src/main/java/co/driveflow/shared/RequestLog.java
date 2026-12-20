package co.driveflow.shared;

import jakarta.servlet.*;
import jakarta.servlet.http.*;
import java.util.UUID;
import org.slf4j.*;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.servlet.HandlerMapping;

@Component
public class RequestLog extends OncePerRequestFilter {
  static final Logger log = LoggerFactory.getLogger(RequestLog.class);

  protected boolean shouldNotFilter(HttpServletRequest r) {
    return !r.getRequestURI().startsWith("/api/");
  }

  protected void doFilterInternal(
      HttpServletRequest r, HttpServletResponse response, FilterChain chain)
      throws ServletException, java.io.IOException {
    long start = System.nanoTime();
    String id = UUID.randomUUID().toString();
    r.setAttribute("df.requestId", id);
    response.setHeader("X-Request-Id", id);
    try {
      chain.doFilter(r, response);
    } finally {
      Object route = r.getAttribute(HandlerMapping.BEST_MATCHING_PATTERN_ATTRIBUTE);
      log.info(
          "requestId={} method={} route={} status={} durationMs={}",
          id,
          r.getMethod(),
          route == null ? "api" : route,
          response.getStatus(),
          (System.nanoTime() - start) / 1000000);
    }
  }
}
