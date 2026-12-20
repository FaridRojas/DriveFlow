# Modelo relacional de DriveFlow

La migración db/V1__driveflow.sql define 16 tablas, una vista, claves foráneas e índices. El siguiente esquema muestra el recorrido principal. El diagrama completo y editable está en db/modelo.mmd.

```mermaid
erDiagram
    APP_USER ||--o| STUDENT : perfil
    APP_USER ||--o| INSTRUCTOR : perfil
    APP_USER ||--o{ AUTH_SESSION : autentica
    STUDENT ||--o{ ENROLLMENT : cursa
    COURSE ||--o{ ENROLLMENT : oferta
    INSTRUCTOR ||--o{ WORK_WINDOW : trabaja
    INSTRUCTOR o|--o{ CALENDAR_EVENT : imparte_o_bloquea
    VEHICLE o|--o{ CALENDAR_EVENT : ocupa
    COURSE o|--o{ CALENDAR_EVENT : programa
    APP_USER ||--o{ CALENDAR_EVENT : crea
    APP_USER ||--o{ BOOKING : registra
    CALENDAR_EVENT ||--o{ BOOKING : contiene
    ENROLLMENT ||--o{ BOOKING : reserva
    BOOKING o|--o| BOOKING : sustituye
    BOOKING ||--o| EVALUATION : acredita
    EVALUATION ||--o{ SKILL_SCORE : incluye
    BOOKING ||--o| REVIEW : recibe
    BOOKING o|--o{ NOTIFICATION : origina
    APP_USER ||--o{ NOTIFICATION : recibe
    APP_USER ||--o{ REQUEST_LOG : solicita
    APP_USER o|--o{ AUDIT_EVENT : actua
    APP_USER {
        uuid id PK
        varchar email UK
        varchar role
        boolean enabled
    }
    STUDENT {
        uuid user_id PK,FK
    }
    INSTRUCTOR {
        uuid user_id PK,FK
        boolean can_practice
        boolean can_theory
    }
    AUTH_SESSION {
        uuid id PK
        uuid user_id FK
        bytea refresh_digest UK
        timestamptz expires_at
    }
    COURSE {
        uuid id PK
        varchar code UK
        smallint practice_hours
        smallint theory_hours
    }
    ENROLLMENT {
        uuid id PK
        uuid student_id FK
        uuid course_id FK
        varchar status
    }
    VEHICLE {
        uuid id PK
        varchar plate UK
        varchar transmission
    }
    WORK_WINDOW {
        uuid id PK
        uuid instructor_id FK
        timestamptz starts_at
        timestamptz ends_at
    }
    CALENDAR_EVENT {
        uuid id PK
        uuid course_id FK
        uuid vehicle_id FK
        uuid instructor_id FK
        uuid created_by FK
        varchar kind
        timestamptz starts_at
        timestamptz ends_at
        smallint capacity
        varchar status
    }
    BOOKING {
        uuid id PK
        uuid event_id FK
        uuid enrollment_id FK
        uuid replaces_id FK,UK
        uuid student_id FK
        uuid course_id FK
        uuid created_by FK
        timestamptz starts_at FK
        timestamptz ends_at FK
        smallint capacity FK
        smallint seat
        varchar status
    }
    EVALUATION {
        uuid booking_id PK,FK
        varchar comments
    }
    SKILL_SCORE {
        uuid booking_id PK,FK
        varchar skill PK
        smallint score
    }
    REVIEW {
        uuid booking_id PK,FK
        smallint stars
    }
    NOTIFICATION {
        uuid id PK
        uuid user_id FK
        uuid booking_id FK
        varchar kind
    }
    REQUEST_LOG {
        uuid user_id PK,FK
        uuid request_key PK
        varchar fingerprint
    }
    AUDIT_EVENT {
        bigint id PK
        uuid actor_id FK
        uuid object_id
        uuid request_id
    }
```

## Tres garantías que debe conservar el diseño

1. Cada práctica usa un vehículo y un instructor. Cada teoría comparte un único evento entre varias reservas. Un bloqueo ocupa solo el recurso afectado. Sin curso, el bloqueo no admite reservas.
2. booking conserva hora, curso, alumno y capacidad de la clase mediante dos claves foráneas compuestas. Eso permite evitar que un alumno tenga dos clases simultáneas y verificar la plaza sin depender de una consulta previa.
3. Cada reemplazo conserva la reserva cancelada con su motivo. Los indicadores se derivan del historial. Un cambio de vista o un reintento HTTP no altera las horas.

> Límite del esquema. La base protege intervalos, titularidad de matrícula y cupos. Actividad de cuentas, elegibilidad, saldo suficiente, asistencia y transiciones válidas se comprueban además en servicios transaccionales.

# Diccionario y propiedad de los datos

UUID identifica los registros del dominio. La auditoría usa una identidad numérica. Los instantes se guardan en timestamptz. Usar Flyway como fuente de cambios y configurar Hibernate en validate. Aplicar V2 y siguientes al evolucionar.

|Entidad|Clave y función en el modelo|
|---|---|
|app_user|Correo normalizado único. Un rol y estado por cuenta. version para edición concurrente.|
|student / instructor|Claves compartidas con app_user y rol verificado. El instructor declara si imparte teoría, práctica o ambas.|
|auth_session|Una fila por sesión con digest de renovación único, expiración y revocación. Al rotar, conservar la fila previa revocada hasta su vencimiento.|
|course|Código único, objetivos en horas y tarifa base entera. Publicar otra versión para cambiar objetivos en uso.|
|enrollment|Une alumno y curso. Una matrícula activa por pareja. Guarda fecha, estado y tarifa acordada.|
|vehicle|Placa única normalizada, modelo, transmisión, odómetro y habilitación. Las paradas temporales usan eventos.|
|work_window|Ventana real por docente. Exclusión GiST para evitar jornadas solapadas. Fechas contiguas son válidas.|
|calendar_event|Clase o bloqueo con intervalo, docente o vehículo, capacidad y estado. Dos exclusiones por recurso para eventos no cancelados.|
|booking|Inscripción a evento. Evita cruce por alumno y duplicado de asiento activo. replaces_id apunta a la anterior, con una sola sustituta posible.|
|evaluation / skill_score|Una evaluación por reserva asistida de práctica. Cada competencia es única por evaluación. Entre 1 y 5 puntos.|
|review|Una calificación privada por reserva asistida. Determinar instructor y autor mediante la reserva.|
|notification|Destinatario y tipo únicos por reserva. Alerta persistente y fecha de lectura opcional.|
|request_log|Clave por actor y UUID del intento. Huella de operación y respuesta mínima para repetir sin crear duplicados. Purgar a las 24 h.|
|audit_event|Registro de cambios por objeto y petición. Datos mínimos en JSON con lista permitida de campos.|
|v_enrollment_hours|Vista con dos filas por matrícula. Expone objetivo, pendientes de asistencia, completadas y libres.|

# Cómo proteger una reserva

Usar transacciones cortas a nivel READ COMMITTED con bloqueo explícito y restricciones de exclusión. Consultar la disponibilidad antes de escribir mejora la interfaz, pero otra persona puede ocupar la franja entretanto.

## Orden obligatorio para todos los comandos de agenda

1. Tomar la identidad de la sesión. Registrar la clave de idempotencia y la huella del método, la ruta y el cuerpo normalizado. Ante clave existente, comprobar permisos y devolver el resultado guardado si coincide. Un contenido distinto produce 409.
2. Identificar los recursos de origen y destino. Bloquear filas con SELECT FOR UPDATE en orden global por tabla y UUID ascendente dentro de cada tabla. Usar cuentas, curso, matrículas, instructores, vehículos, eventos y reservas. Si cambia el conjunto al releer, revertir y recalcular.
3. Una vez adquiridos los bloqueos, volver a leer en sentencias separadas el estado, las versiones, el saldo y las ventanas. Comprobar que el alumno no cruza horarios y que los recursos siguen activos. Toda edición de jornada o baja de recurso toma el mismo bloqueo sobre su propietario.
4. Para práctica, insertar evento y reserva de plaza 1. Para teoría, bloquear la sesión publicada, comprobar que sigue abierta y elegir el menor número de plaza libre entre 1 y capacidad.
5. Insertar avisos, auditoría y resultado de idempotencia. Confirmar. Emitir invalidaciones WebSocket solo tras el commit. En caso de fallo revertir todo. Mapear 23P01 y los duplicados de negocio conocidos a 409 fuera de la transacción fallida.

## Cancelación y cambio atómicos

Dentro de la misma transacción, cancelar la inscripción original y, solo en práctica, el evento asociado. Forzar flush antes de validar el saldo y crear la sustituta. Mantener la teoría para los demás alumnos. Si la nueva reserva falla, revertir también la baja. Nunca encadenar dos llamadas HTTP independientes.

## Asistencia y cierre

El docente envía la lista completa con la versión del evento. Bloquear también las matrículas afectadas. Al cerrar, grabar asistencias, evaluaciones y avisos, finalizar el evento y recalcular cada matrícula. Si hay una discrepancia en la lista, no guardar parcialmente. Repetir solo los errores transitorios, como máximo dos veces con la misma clave.

> Revisión SQL. Ejecutar db/comprobar.sql en una base de prueba. El caso BD11 necesita dos conexiones. Las instrucciones están en db/VALIDACION.md.
