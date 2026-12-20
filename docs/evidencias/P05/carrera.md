# Primera reserva por HTTPS
El 20 de diciembre de 2026 se ejecutó `node infra/test-race.mjs` contra Spring Boot 4.1.0 y el clúster nuevo PostgreSQL 17.10. Código de salida 0. Dos sesiones de alumno distintas leyeron una franja con transmisión automática. Una barrera liberó ambos POST. Resultados 409 y 201, respectivamente. Reserva confirmada 023b6fef-c6a8-497b-bf0e-89051078d628. Repetir la petición ganadora devolvió el mismo UUID y la consulta del alumno perdedor a ese UUID recibió 404. No se conservaron cabeceras de sesión.

## Repetición gráfica

El 20 de diciembre, en 1318cdb, dos contextos Chromium aislados reservaron en paralelo la misma opción automática. Playwright comprobó los códigos 201 y 409 y que ambos avisos estuvieran dentro de la pantalla. [Confirmación](reserva-confirmada.png), [conflicto con alternativas](franja-ocupada.png) y [grabación de la sesión ganadora](primera-reserva.webm). La grabación corresponde a la repetición. El primer ensayo fue HTTP.
