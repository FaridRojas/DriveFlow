# Contrato HTTP y eventos

Prefijo /api/v1. JSON en camelCase, UUID como texto e instantes ISO 8601 con offset. Documentar en openapi.yaml con esquemas de petición, respuesta, errores, autenticación y ejemplos. No aceptar campos internos fuera de la lista del comando.

|Ruta relativa y método|Respuesta y control principal|
|---|---|
|POST /auth/login, /auth/refresh, /auth/logout · GET /me|JWT corto, cookie rotada o 204 al salir. GET /auth/csrf entrega el token exigido para operaciones con cookie.|
|GET, POST y PATCH /users, /vehicles, /courses, /enrollments|Colección y detalle por /{id}. Administración mantiene datos. GET /me/enrollments limita al titular. Usar PATCH para bajas y cambios.|
|GET, POST y DELETE /windows y /blocks|Aplicar permisos de recurso. DELETE /{id} retira una ventana compatible o cancela lógicamente un bloqueo. Auditar el motivo.|
|POST /theory-sessions · DELETE /theory-sessions/{id}|Publicar o cancelar sesión futura sin inscritos activos. Si hay inscritos, indicar que deben gestionarse antes.|
|GET /availability|Exigir enrollmentId, kind, from y to. Filtros instructorId y transmission. Máximo 7 días. Devolver recursos o plazas de teoría y hora del servidor.|
|GET /agenda · GET /bookings/{id}|Filtrar por propietario, fechas y estado. GET /events/{id}/roster lista alumnos solo al docente asignado o a administración.|
|POST /bookings · POST /bookings/{id}/move o /cancel|201 al crear o mover, 200 al cancelar. Web y API envían un único comando por intención.|
|POST /events/{id}/close · GET /enrollments/{id}/progress|Cerrar asistencia y consultar saldos. GET /bookings/{id}/evaluation devuelve las notas autorizadas.|
|POST y GET /bookings/{id}/review|Reseña del titular y lectura restringida a los participantes y administración.|
|GET /notifications · PATCH /notifications/{id}|Solo buzón propio. POST /ws-ticket habilita /ws fuera del prefijo. Publicar agenda.changed o inbox.changed sin datos personales.|
|GET /reports/summary y /audit|Solo administración. Fechas [from,to), paginación y orden estable por instante e identificador.|

# Ejemplos de integración

Las claves son ilustrativas. Sustituirlas por los UUID de las semillas. Ejemplo de práctica un martes de 08:00 a 09:00 en Bogotá. En los ensayos usar un reloj de pruebas dentro de la ventana admitida.

## 1. Confirmar una práctica

```
POST /api/v1/bookings
Idempotency-Key: 11111111-1111-4111-8111-111111111111
Authorization: Bearer <access-token>
Content-Type: application/json

{
  "enrollmentId": "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
  "kind": "PRACTICE",
  "startsAt": "2030-03-05T08:00:00-05:00",
  "instructorId": "bbbbbbbb-bbbb-4bbb-8bbb-bbbbbbbbbbbb",
  "vehicleId": "cccccccc-cccc-4ccc-8ccc-cccccccccccc"
}
```

El servidor deriva alumno, curso, fin y plaza. Devolver 201 con id, eventId, status, startsAt, endsAt, version y Location. En teoría enviar solo enrollmentId, kind=THEORY y eventId. Al cambiar o cancelar exigir If-Match con la versión entre comillas y un motivo.

## 2. Resolver un cruce

```
HTTP/1.1 409 Conflict
Content-Type: application/problem+json

{
  "title": "El vehículo ya tiene una reserva",
  "status": 409,
  "code": "VEHICLE_BUSY",
  "requestId": "dddddddd-dddd-4ddd-8ddd-dddddddddddd"
}
```

## 3. Contrato común de errores

Usar 400 para JSON inválido, 401 sin sesión válida, 403 para operación prohibida, 404 para objeto ajeno que deba ocultarse, 409 para conflictos, 412 para versión obsoleta, 422 para reglas o campos y 429 para frecuencia excedida. No revelar quién ocupó la franja.

Usar una Idempotency-Key nueva por reserva, cambio, cancelación o cierre. Tras perder la respuesta repetir la misma clave y cuerpo. Las listas usan page desde cero, size hasta 100 y respuesta con items, total, page y size.
