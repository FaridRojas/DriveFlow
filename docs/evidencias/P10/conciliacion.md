# Conciliación de escrituras de negocio

20 de diciembre de 2026. En [ServiceIT](../../../backend/src/test/java/co/driveflow/ServiceIT.java) se instalan disparadores después de las semillas y solo en PostgreSQL desechable. La sonda guarda el identificador de transacción y la tabla. No copia filas, claves, correos ni contraseñas. Las migraciones y el esquema de la demo quedan intactos.

## Dos controles independientes

1. El disparador de cada tabla registra altas, modificaciones y bajas confirmadas en usuarios, alumnos, docentes, jornadas, vehículos, cursos, matrículas, eventos, reservas, notificaciones, evaluaciones, puntuaciones y reseñas. Otro hace lo mismo sobre audit_event. El ensayo falla si hay una transacción de negocio sin auditoría o una auditoría sin cambios. Una transacción puede afectar muchas filas. Por ejemplo, el cierre de una clase de diez alumnos produce un único cierre con su evento como objeto.
2. [La matriz HTTP](../../../infra/test-permissions.mjs) obtiene X-Request-Id del servidor y lo contrasta con todas las páginas de GET /audit. Verifica acción, tipo, objeto y actor de cada comando probado, y la ausencia de registros para los comandos rechazados, las lecturas y el marcado repetido del mismo aviso. [La serie de jornadas](../../../infra/test-calendar.mjs) comprueba además los 52 objetos, actor, fecha y la solicitud común. La interfaz de informes permite consultar el objeto y la solicitud.

Las operaciones de identidad técnica como renovación de sesión, credenciales, tickets efímeros e idempotencia no son escrituras de negocio. La prueba excluye la carga inicial y la preparación SQL del recordatorio. Una simulación de cambio de reserva que se revierte tampoco aparece entre los cambios confirmados. El programador registra el aviso con actor nulo, visible como Sistema, y un identificador propio al no existir una petición HTTP.

## Resultado en PostgreSQL real

El 20 de diciembre a las 13:01, el conjunto ampliado con Testcontainers y el candidato produjo el siguiente resumen.

```text
Permissions 51 operations 47 protected x 6 identities. 291 authenticated requests, 32 commands reconciled.
Calendar 52/52 windows and audit records. Atomic series, adjacent shifts, partial blocks 4/2/4, multiple conflicts and resource eligibility passed.
Reconciliation {transactions=82, mutations=216, audits=133, mismatch=0}
Reconciliation {transactions=1, mutations=1, audits=1, mismatch=0}
```

El 100 % se refiere a las 83 transacciones de negocio observadas en ese ensayo. Las dos llamadas al recordatorio produjeron una sola notificación y un solo registro. Las escrituras anteriores a la corrección conservan sus identificadores históricos. No se reconstruyeron solicitudes antiguas ni se insertaron datos de prueba en la base aprobada.
