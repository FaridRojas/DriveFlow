package co.driveflow.shared;

import static co.driveflow.shared.ApiError.require;

import jakarta.servlet.http.HttpServletRequest;
import java.time.Instant;
import java.util.*;
import org.springframework.core.MethodParameter;
import org.springframework.http.*;
import org.springframework.http.converter.HttpMessageConverter;
import org.springframework.http.server.*;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.servlet.mvc.method.annotation.ResponseBodyAdvice;

/**
 * Common representation for lists returned by the API. Detail projections retain their own shape.
 */
@RestControllerAdvice(basePackages = "co.driveflow")
public class Lists implements ResponseBodyAdvice<Object> {
  @Override
  public boolean supports(
      MethodParameter method, Class<? extends HttpMessageConverter<?>> converter) {
    return true;
  }

  @Override
  public Object beforeBodyWrite(
      Object body,
      MethodParameter method,
      MediaType media,
      Class<? extends HttpMessageConverter<?>> converter,
      ServerHttpRequest request,
      ServerHttpResponse response) {
    if (!(body instanceof List<?> list) || !(request instanceof ServletServerHttpRequest servlet))
      return wire(body);
    HttpServletRequest req = servlet.getServletRequest();
    int page = number(req, "page", 0);
    int size = number(req, "size", 50);
    require(
        page >= 0 && size >= 1 && size <= 100, 422, "Consulta entre una y cien filas por página.");
    int start = (int) Math.min((long) page * size, list.size());
    return Map.of(
        "page",
        page,
        "size",
        size,
        "total",
        list.size(),
        "items",
        wire(list.subList(start, Math.min(start + size, list.size()))),
        "serverTime",
        Instant.now());
  }

  static Object wire(Object value) {
    if (value instanceof List<?> list) return list.stream().map(Lists::wire).toList();
    if (!(value instanceof Map<?, ?> map)) return value;
    var result = new LinkedHashMap<String, Object>();
    map.forEach(
        (key, v) -> {
          String name = key.toString();
          if (name.indexOf('_') >= 0) {
            String[] parts = name.split("_");
            StringBuilder camel = new StringBuilder(parts[0]);
            for (int i = 1; i < parts.length; i++)
              if (!parts[i].isEmpty())
                camel
                    .append(Character.toUpperCase(parts[i].charAt(0)))
                    .append(parts[i].substring(1));
            name = camel.toString();
          }
          result.put(name, wire(v));
        });
    return result;
  }

  static int number(HttpServletRequest req, String name, int fallback) {
    try {
      return req.getParameter(name) == null ? fallback : Integer.parseInt(req.getParameter(name));
    } catch (NumberFormatException ex) {
      require(false, 422, "Paginación inválida.");
      return fallback;
    }
  }
}
