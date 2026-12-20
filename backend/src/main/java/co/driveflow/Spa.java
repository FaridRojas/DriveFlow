package co.driveflow;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
class Spa {
  @GetMapping({
    "/acceso",
    "/alumno/inicio",
    "/alumno/reservar",
    "/alumno/agenda",
    "/instructor/agenda",
    "/instructor/clases/{id}",
    "/admin/agenda",
    "/admin/reservar",
    "/admin/catalogos",
    "/admin/indicadores",
    "/avisos"
  })
  String index() {
    return "forward:/index.html";
  }
}
