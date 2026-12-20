package co.driveflow.shared;

import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.context.request.RequestAttributes;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.server.ResponseStatusException;

@RestControllerAdvice
public class ApiError {
  public static void require(boolean valid, int status, String message) {
    if (!valid) throw new ResponseStatusException(HttpStatus.valueOf(status), message);
  }

  @ExceptionHandler(ResponseStatusException.class)
  ProblemDetail rule(ResponseStatusException e) {
    return problem(e.getStatusCode(), e.getReason());
  }

  @ExceptionHandler(IllegalArgumentException.class)
  ProblemDetail invalid() {
    return problem(HttpStatus.UNPROCESSABLE_CONTENT, "Valor de campo inválido.");
  }

  @ExceptionHandler(DataIntegrityViolationException.class)
  ProblemDetail conflict() {
    return problem(HttpStatus.CONFLICT, "El recurso ya está ocupado o registrado.");
  }

  private ProblemDetail problem(HttpStatusCode status, String message) {
    var p = ProblemDetail.forStatusAndDetail(status, message);
    p.setProperty(
        "requestId",
        RequestContextHolder.currentRequestAttributes()
            .getAttribute("df.requestId", RequestAttributes.SCOPE_REQUEST));
    p.setProperty("code", "DF_" + status.value());
    return p;
  }
}
