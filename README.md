# <img src="frontend/public/mark.svg" alt="" width="34" align="absmiddle"> DriveFlow · Reservas de clases de conducción

**Dos alumnos eligen el mismo vehículo a la misma hora. ¿Quién se queda con la clase?** DriveFlow confirma una sola reserva, conserva el saldo del otro alumno y le ofrece horarios alternativos.

Proyecto individual para una academia ficticia de Bogotá. La interfaz en **Angular 22 y TypeScript** y la API REST en **Spring Boot 4 y Java 21** se distribuyen en un solo JAR. **PostgreSQL 17** conserva las reservas, el progreso de cada alumno y la auditoría de cambios. El pipeline de **Jenkins** verifica los cambios y despliega la aplicación con **Docker** en el entorno local.

[Ver la prueba de concurrencia](docs/evidencias/P05/carrera.md) · [Explorar la API](openapi.yaml) · [Revisar las pruebas](#resultados-verificados) · [Probar el código](#pruebas-desde-un-clon-limpio)

![Portal de alumno en Angular con horas disponibles, próxima clase y evaluación por habilidad](docs/evidencias/P09/inicio-10.png)

## Una reserva, tres perspectivas

| Perfil | Qué puede hacer | Vista real |
| --- | --- | --- |
| Alumno | Filtrar por fecha, instructor y transmisión, mover una clase y consultar saldo y evaluación. | [Vista móvil](docs/evidencias/P09/alumno-1-chromium-360.png) |
| Instructor | Definir jornadas, consultar su agenda, registrar asistencia y evaluar cinco habilidades. | [Agenda](docs/evidencias/P09/docente-1-chromium-1440.png) |
| Administración | Gestionar la flota, reservar por un alumno y consultar ocupación, ausentismo y auditoría. | [Indicadores](docs/evidencias/P09/admin-chromium-1440.png) |

### Qué sucede al confirmar

| Alumno que obtiene la clase · HTTP 201 | Alumno que encuentra el horario ocupado · HTTP 409 |
| --- | --- |
| ![Reserva confirmada con ocho horas libres](docs/evidencias/P05/reserva-confirmada.png) | ![El otro alumno conserva nueve horas y ve alternativas](docs/evidencias/P05/franja-ocupada.png) |

1. **Angular** combina los [filtros reactivos](frontend/src/app/availability-filters.ts) y muestra la disponibilidad. Cada confirmación lleva una [clave de idempotencia](frontend/src/app/booking.ts) para reconocer los reintentos.
2. **Spring Boot** vuelve a validar titularidad, horas y disponibilidad en una [transacción](backend/src/main/java/co/driveflow/scheduling/Bookings.java). En una práctica, la confirmación vincula al alumno, el instructor y el vehículo. En teoría se ocupa una plaza del grupo.
3. **PostgreSQL** impide cruces de horario mediante [restricciones de exclusión](backend/src/main/resources/db/migration/V1__driveflow.sql). Tras confirmar la transacción, [WebSocket](backend/src/main/java/co/driveflow/messaging/Live.java) avisa a los clientes para que actualicen la agenda.

La primera versión serializa las escrituras de agenda y catálogo de la academia. Esto simplifica el control del saldo, pero limita las escrituras simultáneas entre recursos independientes. [Decisión de diseño](docs/decisiones/agenda.md) · [Modelo relacional](db/modelo.mmd) · [Prueba de concurrencia](frontend/e2e/contention.spec.ts)

Las [rutas de Angular](frontend/src/app/app.routes.ts) guían a cada perfil a su portal. La [API](backend/src/main/java/co/driveflow/identity) comprueba las credenciales y cada operación valida qué datos puede consultar o modificar el usuario. La [matriz de permisos](infra/test-permissions.mjs) prueba, entre otros casos, que un alumno no pueda consultar la reserva de otro.

## Resultados verificados

El [pipeline de Jenkins](Jenkinsfile) compila Angular, empaqueta la interfaz en el JAR de Spring Boot y ensaya la imagen de Docker con una base desechable antes de actualizar la demo local. Estos resultados corresponden a la [ejecución local #10](docs/evidencias/P10/entrega.md#resultados-de-jenkins-10) del 20 de diciembre de 2026, revisión `0dd5bc6`.

| Control | Resultado | Evidencia |
| --- | --- | --- |
| Pruebas automatizadas | 41 pruebas de Angular, 5 de Java y 15 recorridos en Chromium y Firefox | [Vitest](frontend/src/app/catalog.spec.ts) · [JUnit y Testcontainers](backend/src/test/java/co/driveflow/ServiceIT.java) · [Playwright](docs/evidencias/P09/accesibilidad.md) |
| Autorización y trazabilidad | 47 operaciones protegidas probadas con seis identidades y 83 de 83 transacciones conciliadas | [Permisos](docs/evidencias/P03/pruebas.md) · [Auditoría](docs/evidencias/P10/conciliacion.md) |
| Calidad y seguridad | SonarQube midió 86,9 % de cobertura del código nuevo. Trivy no detectó hallazgos altos o críticos en la versión de entrega y sus imágenes en ese análisis. | [Informe de entrega](docs/evidencias/P10/entrega.md#resultados-de-jenkins-10) · [Control de bloqueo](docs/evidencias/P10/negativo.md) |

En un [ensayo de carga independiente](docs/evidencias/P09/carga.md#resultado-acotado) con 20 clientes y 10.000 reservas sintéticas, el 95 % de las consultas de disponibilidad tardó **57,74 ms o menos**. El percentil 95 de las reservas confirmadas fue **68,43 ms**. Son mediciones locales de la revisión `1d05334`.

## Cómo se validó el trabajo con IA

Codex implementó, probó, refactorizó y documentó cambios a partir de [criterios de aceptación](docs/01_producto.md). La revisión manual de la flota reveló un defecto que las pruebas de API no habían detectado. Angular enviaba el kilometraje como texto y el servidor rechazaba un valor válido.

El caso se reprodujo en el navegador antes de corregir el formulario. Las diez primeras pruebas de regresión fallaron con la versión anterior. Tras el cambio pasaron las once del catálogo, incluida una prueba adicional de jornadas. Después de reservar el vehículo desde administración, se verificaron el kilometraje en PostgreSQL y la clase en las agendas del alumno y del instructor.

[Incidencia y corrección](docs/evidencias/P04/formulario-flota.md) · [Registro de uso de IA](docs/ia/uso.md) · [Decisiones y validaciones](docs/ia/validacion.md)

## Pruebas desde un clon limpio

Las pruebas de Angular requieren Git, **Node.js 24.18.1** y **npm 11.19.0**. Puedes ejecutarlas sin configurar una base de datos ni una cuenta de la aplicación.

```sh
git clone https://github.com/FaridRojas/DriveFlow.git
cd DriveFlow
node infra/stage.mjs
cd build/candidate/frontend
npm ci --no-audit --no-fund
npm test
npm run build
```

Para repetir las pruebas basta con volver a ejecutar `npm test` en `build/candidate/frontend`. El comando de preparación requiere que `build/candidate` aún no exista.

<details>
<summary>Probar el backend con PostgreSQL y Testcontainers</summary>

En Linux o WSL, con JDK 21, Gradle 9.6.0 y Docker disponibles, continúa desde la carpeta del frontend del paso anterior.

```sh
cd ../backend
DF_TESTCONTAINERS=true gradle -Pcandidate --max-workers=2 check jacocoTestReport
```

Las pruebas de integración crean su propio PostgreSQL y usan cuentas ficticias. Los informes de pruebas y cobertura quedan en `build/reports/` dentro del backend.

</details>

## Alcance de la demostración

La aplicación usa datos ficticios. La demo y los paneles de CI se ejecutan en un entorno local. Las dependencias históricas se conservan con fines de comparación y tienen hallazgos conocidos. Para reproducir la entrega usa el [perfil validado](infra/candidate). La revisión especializada con lectores de pantalla sigue pendiente.

[Operación local](docs/operacion-local.md) · [Seguridad](SECURITY.md) · [Matriz de aceptación](ESTADO.md) · [Migraciones Flyway](backend/src/main/resources/db/migration)
