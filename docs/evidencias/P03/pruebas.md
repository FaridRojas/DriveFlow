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

## Matriz ampliada del 20 de diciembre de 2026

En la copia Linux desechable, desde backend, `DF_TESTCONTAINERS=true DOCKER_HOST=unix:///var/run/docker.sock gradle --rerun-tasks -Pcandidate test jacocoTestReport --max-workers=1` terminó con salida 0 a las 12:59 de Bogotá. [ServiceIT](../../../backend/src/test/java/co/driveflow/ServiceIT.java) arranca una instancia limpia por ejecución. El primer intento del nuevo ensayo solo buscaba la jornada en la primera página del administrador. La prueba recorre ahora todas las páginas.

[La matriz ejecutable](../../../infra/test-permissions.mjs) coteja 51 operaciones de OpenAPI. Cada uno de los 47 métodos protegidos se invoca con administración, alumno titular y ajeno, instructor asignado y ajeno, y sin credenciales. Se comprueban también CSRF, acceso, renovación y cierre en los cinco perfiles autenticados. La prueba comprueba los estados 200, 201, 401, 403 y 404 según la operación, los identificadores de agenda, los buzones, la proyección de turnos y la ausencia de campos sensibles en los errores. Para cambiar una reserva como administrador y como titular se crean reservas independientes.

Se rechazaron con 409 las bajas de alumno e instructor con clase pendiente. La sesión y el estado habilitado se conservaron. Un campo de estado textual ahora da 422. Tras inactivar otra cuenta con matrícula, la oferta queda vacía y el servidor impide una reserva administrativa directa. El historial y las consultas de progreso permanecen disponibles.

La matriz contrastó 291 respuestas autenticadas con la auditoría paginada. Los 32 comandos que debían generar cambios coincidieron en solicitud HTTP, actor, acción, tipo e identificador. Las consultas, denegaciones y segundas lecturas de avisos no produjeron entradas. Las sondas transaccionales del conjunto inicial registraron 66 transacciones de negocio, 144 cambios de filas y 66 entradas de auditoría, más un recordatorio para dos llamadas al programador. Cero transacciones sin pareja. La ampliación del calendario añade casos a estos totales.
