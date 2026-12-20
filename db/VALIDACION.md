# Cómo validar el modelo

## Entorno de prueba

Usar una **base nueva y desechable**, con extensión btree_gist disponible. Los scripts se ejecutan desde la carpeta del paquete. Ajustar la conexión con las variables locales de libpq. No almacenar contraseñas en estos documentos.

```sh
psql -X -v ON_ERROR_STOP=1 -f db/V1__driveflow.sql
psql -X -v ON_ERROR_STOP=1 -f db/comprobar.sql
```

Si Flyway aplicó V1, ejecutar solo comprobar.sql. El segundo archivo contiene pruebas negativas en subtransacciones. Devuelve BD01 a BD10 y ejecuta ROLLBACK. No incluirlo en la carpeta de migraciones.

## BD11 · Dos conexiones independientes

En la sesión A de una BD de prueba limpia, ejecutar primero el siguiente bloque. La preparación se confirma antes de abrir la transacción que retiene el vehículo.

```sql
BEGIN;
INSERT INTO app_user(id,email,display_name,password_hash,role)
VALUES ('11111111-1111-4111-8111-111111111111','bd11@example.invalid','Prueba','!disabled!','ADMIN');
INSERT INTO vehicle(id,plate,model,transmission)
VALUES ('22222222-2222-4222-8222-222222222222','BD11','Prueba','MANUAL');
COMMIT;
```

Ejecutar este mismo bloque en A y luego en B sin confirmar todavía en A.

```sql
BEGIN;
SET LOCAL lock_timeout = '90s';
INSERT INTO calendar_event(kind,starts_at,ends_at,vehicle_id,created_by)
VALUES ('VEHICLE_BLOCK','2030-05-10 08:00-05','2030-05-10 09:00-05',
'22222222-2222-4222-8222-222222222222','11111111-1111-4111-8111-111111111111');
```

B debe esperar. En A ejecutar `COMMIT` antes de 90 segundos. B debe recibir SQLSTATE 23P01 por car_busy. En B ejecutar `ROLLBACK`. Consultar en cualquier sesión.

```sql
SELECT count(*) AS ocupaciones
FROM calendar_event
WHERE vehicle_id='22222222-2222-4222-8222-222222222222'
AND status <> 'CANCELLED';
```

Resultado esperado de exactamente una ocupación. La prueba BD11 deja esas tres filas en la base desechable. No repetir en una base que tenga datos reales. Al terminar, cerrar ambos clientes.

## Evidencia del diseño inicial

Se probó el SQL directamente en PostgreSQL 17.10 aislado, en Windows, con el cliente psycopg. Se crearon 16 tablas y una vista. Pasaron BD01 a BD10 y se comprobó que quedaban cero usuarios tras el ROLLBACK. Se hizo el ensayo equivalente a BD11 con dos conexiones, IDs generados y dos bloqueos sobre el mismo vehículo. Una confirmó y otra devolvió 23P01 car_busy. Se detuvo el proceso de prueba.

El ensayo comprueba restricciones del esquema. Dot debe añadir pruebas de integración para las reglas de aplicación con Spring, Flyway y Testcontainers, especialmente saldo, autorización, concurrencia de reservas completas y emisión de avisos tras commit.
