# Identidad y permisos

20 de diciembre de 2026. La suite Angular con `npm test -- --coverage` pasó sus 29 pruebas, incluidas la renovación compartida y la salida. ServiceIT arrancó Spring con PostgreSQL 17.10 en Testcontainers y ejecutó [test-catalog](../../../infra/test-catalog.mjs), [test-service](../../../infra/test-service.mjs) y [test-live](../../../infra/test-live.mjs) con salida 0. Rechazó desactivar al último administrador, acceder a progreso ajeno y reutilizar sesiones revocadas. El ticket WebSocket reutilizado se rechazó con 1008. Se probaron accesos y redirecciones de los tres perfiles en Playwright. La [prueba de dos pestañas](../P11/entrega.md) comprobó la revocación al recargar en cada rol. Queda la matriz exhaustiva por operación.

Se amplió la matriz con `node infra/test-boundaries.mjs` sobre Windows. Trece respuestas 403 ante lecturas de catálogos, auditoría y calendario desde roles sin permiso. Se inició sesión con una cuenta nueva, se desactivó y las siguientes renovación y entrada fueron rechazadas con 401. Salida 0.

## Revisión de lecturas en la demo

`node infra/check-roles.mjs` devolvió 0 con TLS validado. Cinco sesiones independientes y 21 rutas por sesión, con cinco revocaciones adicionales. La práctica de referencia pertenece al alumno 7 y a docente-2. Cada fila representa los códigos HTTP esperados y observados. Se comprobó la ausencia de hashes y tokens en todas las respuestas y de datos de terceros en los errores.

| Rutas | Admin | Titular | Otro alumno | Docente asignado | Otro docente |
|---|---|---|---|---|---|
| me, agenda, notifications e instructores disponibles | 200 | 200 | 200 | 200 | 200 |
| Colección y detalle en users, courses, vehicles y enrollments | 200 | 403 | 403 | 403 | 403 |
| windows, blocks y theory-sessions | 200 | 403 | 403 | 200 | 200 |
| reports/summary y audit | 200 | 403 | 403 | 403 | 403 |
| Progreso de la matrícula | 200 | 200 | 404 | 404 | 404 |
| Detalle de la reserva | 200 | 200 | 404 | 200 | 404 |
| Evento y roster | 200 | 404 | 404 | 200 | 404 |
| me después de logout | 401 | 401 | 401 | 401 | 401 |

El resultado 200 en agenda o buzón se limita a la proyección del actor. Las pruebas de escritura y de otros propietarios figuran en P04–P08. Este muestreo no representa todas las combinaciones de operaciones de escritura.
