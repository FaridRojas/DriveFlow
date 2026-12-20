# Monolito modular y despliegue

Una aplicación Spring Boot sirve la compilación de Angular y la API en el mismo origen. PostgreSQL guarda las reservas y sus movimientos. Un único proceso de negocio mantiene la creación de una práctica dentro de una transacción.

```mermaid
flowchart TB
    A[Angular · tres perfiles] -->|HTTPS /api/v1| B[Spring Boot · un proceso]
    B --> C[Identidad y autorización]
    B --> D[Catálogos y matrículas]
    B --> E[Jornadas y reservas]
    B --> F[Aprendizaje e informes]
    E -->|transacción| P[(PostgreSQL 17)]
    C --> P
    D --> P
    F --> P
    E -->|después del commit| N[Avisos y eventos]
    N -->|WebSocket /ws| A
    J[Jenkins · agente aislado] -->|prueba y empaqueta| I[Imagen con Angular y API]
    I -->|Compose| B
```

## Límites de los módulos

|Paquete del backend|Responsabilidad y dependencias|
|---|---|
|identity|Autenticación, sesiones y autorizaciones sobre cada recurso. Da al resto de módulos el actor verificado.|
|academy|Estudiantes, instructores, cursos, matrículas y vehículos. Expone consultas de elegibilidad y bloqueo de filas.|
|scheduling|Jornadas, eventos, reservas y cancelaciones. Coordina la transacción, consulta academy y genera avisos tras cambios.|
|learning|Cierre, asistencia, evaluación, reseñas y progreso. Usa las operaciones de scheduling y academy en la misma transacción.|
|reporting y messaging|Proyecciones de lectura, avisos, recordatorios y canal en vivo. Una caída del canal no deshace una reserva confirmada.|

## Organización del código

Dentro de cada módulo separar API, aplicación, dominio y persistencia. Usar DTO validados en el límite HTTP y repositorios internos. No exponer entidades JPA ni acceder a tablas de otros módulos para escribir al margen de sus servicios.

En desarrollo, usar proxy de Angular para /api y /ws. En la imagen final, servir index.html solo para rutas SPA válidas. Los errores de /api conservan JSON. La base queda en red privada y Jenkins se ejecuta por separado.

# Requisitos no funcionales

Aplicar estos criterios al candidato final con datos sintéticos. Son umbrales de aceptación propuestos. Guardar resultados medidos, incluso si no se alcanza el objetivo.

|ID|Objetivo|Cómo comprobarlo|
|---|---|---|
|RNF01|Autorización|Probar cada operación protegida con el rol correcto, otro rol y otro propietario. Ningún dato de terceros en errores, avisos o respuestas.|
|RNF02|Integridad|Veinte solicitudes por el mismo recurso o última plaza. Solo una se confirma. Cero solapes, saldos negativos y cambios parciales. Repetir 10 veces con datos nuevos.|
|RNF03|Rendimiento|Perfil de referencia de 4 CPU y 8 GB para la app y BD. Con 10.000 reservas, 20 usuarios y 5 minutos tras 1 de calentamiento, p95 de disponibilidad semanal menor de 500 ms y escritura menor de 800 ms.|
|RNF04|Accesibilidad|Flujos esenciales utilizables con teclado, foco visible, etiquetas programáticas y errores anunciados. Contraste mínimo 4,5 a 1 en texto normal. Revisar WCAG 2.2 AA sin afirmar certificación.|
|RNF05|Compatibilidad|Ejecutar Playwright en Chromium y Firefox a 360, 768 y 1440 px. Ningún botón esencial oculto. Filtros y horario local persisten tras recargar.|
|RNF06|Recuperación|Si falla el canal en vivo, refrescar por HTTP cada 30 s mientras la agenda esté visible. Con conexión estable, el segundo cliente refleja el cambio en 3 s.|
|RNF07|Privacidad|Sin secretos en Git, logs o capturas. Auditar el 100 % de las escrituras de negocio con actor, acción, objeto, fecha y solicitud. Verificar una muestra por tipo.|
|RNF08|Mantenimiento|Cobertura de líneas de negocio ≥ 80 % en Java y de funciones de reserva ≥ 80 % en Angular. Pruebas explícitas para cada regla crítica incluso con cobertura alta.|
|RNF09|Reproducibilidad|Levantar desde cero con Compose, migraciones y datos demo. Restaurar una copia en otra BD. Comparar recuentos y saldos en menos de 15 minutos con el conjunto de prueba.|
|RNF10|Seguridad de entrega|CI marca fallo ante secretos confirmados o hallazgos altos o críticos aplicables. Distinguir escaneo fallido de informe limpio. Ninguna publicación automática.|

# Seguridad y permisos efectivos

Las guardas de Angular orientan la navegación. Cada consulta del servidor limita los resultados al actor autenticado, incluso al recuperar objetos por UUID. Denegar las operaciones que no figuran en la política.

|Operación|Estudiante|Instructor|Administración|
|---|---|---|---|
|Cuenta y sesión|Propia|Propia|Altas y bajas|
|Cursos y matrícula|Leer los propios|Ver grupo asignado|Gestionar|
|Reservas y agenda|Gestionar propias|Leer las asignadas|Gestionar todas|
|Turnos y bloqueos|Ver horas libres|Solo su horario|Gestionar todos|
|Cerrar y evaluar|Leer resultado propio|Solo clase asignada|Consultar|
|Reseñas privadas|Crear y leer propia|Leer las recibidas|Consultar|
|Avisos personales|Propios|Propios|Propios|
|Informes y auditoría|Sin acceso|Sin acceso|Consultar|

## Sesión y protección de datos

1. Crear contraseñas por canal local y guardar solo hash Argon2id con sal individual. Partir de 19 MiB, dos iteraciones y paralelismo 1. Medir coste. Aplicar límites por cuenta e IP, respuesta genérica y espera progresiva.
2. Usar Spring Security y una biblioteca JWT establecida. Verificar firma, algoritmo permitido, emisor, audiencia, expiración y sesión activa por sid. JWT de acceso de 10 min en memoria. Renovación opaca de hasta 7 días en cookie HttpOnly, Secure y SameSite=Strict, con hash en auth_session.
3. Rotar la renovación, revocar al cerrar sesión, desactivar cuenta o detectar reutilización. Proteger operaciones con cookie mediante token CSRF y comprobación de origen. Usar HTTPS en demo y evitar permitir orígenes comodín.
4. Para WebSocket del mismo origen emitir un ticket opaco de un solo uso y 30 s por HTTP autenticado. Autenticar en el primer mensaje, caducar la conexión al expirar la sesión y no aceptar temas arbitrarios. No enviar JWT por URL. Solo invalidaciones de fechas o avisos propios.
5. Logs estructurados con requestId, estado, ruta normalizada y duración. Excluir tokens, contraseñas, nombres, placas y evaluaciones. Separar credenciales de migración de los permisos de ejecución. Prohibir edición y borrado de auditoría al rol de la aplicación.
