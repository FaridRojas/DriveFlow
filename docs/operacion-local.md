# Guía de operación local

[Volver a DriveFlow](../README.md) · [Seguridad de la demostración](../SECURITY.md)

Esta guía describe la instalación de referencia en Windows con WSL 2. Las direcciones de bucle local solo funcionan en el equipo que ejecuta cada servicio. Clonar el repositorio no instala la distribución DriveFlow-CI, sus imágenes ni sus credenciales. Para probar el código en otro equipo, empieza con las [pruebas desde un clon limpio](../README.md#pruebas-desde-un-clon-limpio).

## Demo instalada con Jenkins

Abre [DriveFlow](https://127.0.0.1:18446/acceso). Este es el candidato parcheado, instalado con Jenkins en WSL 2 DriveFlow-CI. El certificado TLS local es autofirmado. Ninguna autoridad se añade al equipo. Verifica la salud con el certificado de esta instalación antes de aceptar la excepción local del navegador.

Ejecuta los comandos de PowerShell desde la raíz del repositorio. El último comando copia la contraseña compartida por las cuentas ficticias. Borra el portapapeles al terminar.

```powershell
./infra/demo.ps1 estado
./infra/demo.ps1 salud
./infra/demo.ps1 clave
```

Tras un reinicio, ejecuta `./infra/driveflow-ci/entorno.ps1 iniciar` y después `./infra/demo.ps1 iniciar`. Usa `./infra/demo.ps1 detener` para parar solo la aplicación y la base de esta demo. El volumen persiste. Las claves y respaldos están en el directorio privado de runner dentro de la distribución, fuera del repositorio. No reutilices contraseñas ni ingreses datos reales.

| Perfil | Cuenta ficticia | Recorrido |
| --- | --- | --- |
| Alumno | alumno-1@example.invalid | Inicio → Reservar → elegir matrícula, fecha y transmisión → revisar franja → confirmar. La agenda permite mover, cancelar y consultar resultados. |
| Instructor | docente-2@example.invalid | Mi agenda → Asistencia en la práctica vencida del alumno 7 → marcar presente, indicar cinco notas y una observación → Cerrar clase. |
| Administración | admin@example.invalid | Catálogos → gestionar personas, cursos, flota o jornadas. Indicadores permite consultar el período y la auditoría. |

La instalación crea 25 cuentas. Para la carrera manual abre dos perfiles de navegador independientes y usa alumno-8 y alumno-9, con el mismo dominio de la tabla. Elige el mismo automático, docente y hora antes de confirmar. La franja desaparece al actualizar y solo se genera una reserva. [Ver grabación](evidencias/P05/primera-reserva.webm).

Para crear un vehículo, entra en **Catálogos → Flota** y escribe el kilometraje en números enteros, incluido cero para un vehículo nuevo. Las prácticas combinan las jornadas con la flota disponible. La asignación de ambos recursos se guarda al confirmar la reserva. Consulta la [guía de asignación](evidencias/P04/formulario-flota.md).

Las jornadas se generan para los próximos 30 días en la primera instalación. Para prolongar el calendario usa Catálogos → Jornadas. En cada instalación nueva, la práctica del alumno 7 puede cerrarse una sola vez. La instalación temporal de CI siempre vuelve a generarla. El perfil de demo es local, sin entregas externas ni mensajes reales.

## Perfil histórico en Windows sin Docker

El perfil histórico conserva dependencias con hallazgos conocidos. Ejecútalo solo para reproducir los ensayos en un entorno aislado. Su dirección es [localhost en 18443](https://localhost:18443/acceso) y usa PostgreSQL 17.10 en 127.0.0.1:55439. Tiene datos y credenciales independientes de la demo aprobada. El acceso se gestiona en el equipo que creó la instalación.

Usar un clon local independiente en un equipo Windows x64 con PowerShell, Git, curl y tar disponibles. La preparación descarga herramientas portátiles oficiales en `%LOCALAPPDATA%\DriveFlow`. Las credenciales, el certificado privado, el clúster, los navegadores de ensayo y los logs se guardan en esa carpeta. Los scripts pueden reutilizar las herramientas ya instaladas allí.

```powershell
./infra/prepare-windows.ps1
./infra/start.ps1 -Rebuild
```

La primera construcción requiere acceso a los registros oficiales de npm, Gradle y Maven. Usa el lock de npm y el wrapper Gradle con verificación de SHA-256. Flyway aplica las migraciones pendientes y el perfil demo crea los datos iniciales en una base nueva. Para detener exclusivamente el proceso de la aplicación de esta copia y el clúster del proyecto:

```powershell
./infra/stop.ps1
```

## Pruebas

Los comandos siguientes corresponden al perfil histórico en Windows con una base desechable. Las pruebas funcionales crean y cancelan reservas y algunas cierran clases preparadas. La carrera conserva una reserva que puedes inspeccionar en la agenda. Los casos de integración de Jenkins crean su propia base desechable por Testcontainers.

```powershell
. ./infra/local-env.ps1
$env:NODE_EXTRA_CA_CERTS="$rt/demo.crt"
node infra/test-race.mjs
node infra/test-service.mjs
node infra/test-catalog.mjs
node infra/test-live.mjs
node infra/test-contention.mjs
node infra/test-lots.mjs
node infra/test-boundaries.mjs
node infra/test-completion.mjs
./infra/restore-check.ps1
```

```powershell
. ./infra/local-env.ps1
$env:PLAYWRIGHT_BROWSERS_PATH="$rt/browsers"
Push-Location frontend
./node_modules/.bin/playwright.cmd install chromium firefox
node $npmCli test -- --coverage
node $npmCli run e2e
node check-live.mjs
Pop-Location
Push-Location backend
./gradlew.bat check jacocoTestReport
Pop-Location
```

Con el perfil histórico ya instalado y detenido, la prueba limitada a cuatro CPU lógicas y 8 GiB compartidos se reproduce con `./infra/test-load-capped.ps1` desde PowerShell de 64 bits. Para repetir sin el límite conjunto con PostgreSQL en ejecución usa `./infra/test-load.ps1`. Crea una base independiente con prefijo df_load_, añade 10.000 reservas históricas, levanta una segunda API en 18444 y la detiene al finalizar. La recuperación usa pg_dump y pg_restore sobre una base nueva con prefijo df_restore_. Los archivos de respaldo se conservan en la carpeta local privada de DriveFlow.

## Comprobar la demo aprobada desde Windows

Con `./infra/demo.ps1 estado` y `./infra/demo.ps1 salud` compruebas los contenedores y TLS sin crear sesiones. El formulario de acceso está en [127.0.0.1:18446](https://127.0.0.1:18446/acceso). La demo conserva las altas y clases del usuario entre actualizaciones. Los datos disponibles pueden diferir de la instalación inicial.

Las pruebas que crean cuentas, cambian horarios o envían el formulario de acceso se ejecutan en los entornos desechables de Jenkins. La matriz de permisos y los disparadores de conciliación usan un PostgreSQL nuevo de Testcontainers. El recorrido de accesibilidad y la creación de jornadas en navegador se ejecutan dentro del ensayo Compose en 18445. No apuntes esos recorridos a la base persistente.

## Integración Linux y controles de salida

Desde el equipo de referencia puedes consultar [Jenkins](http://127.0.0.1:18081/job/DriveFlow/), [los informes de la entrega 10](http://127.0.0.1:18081/job/DriveFlow/10/artifact/reports/) y [SonarQube](http://127.0.0.1:19000/). Requieren acceso al entorno local.

[Guía de la distribución DriveFlow-CI](../infra/driveflow-ci/README.md). El agente local `driveflow-linux` ejecuta el Jenkinsfile y Testcontainers con el socket estándar. Este comando analiza el último commit y puede actualizar la demo local si supera los controles.

```powershell
./infra/driveflow-ci/entorno.ps1 pipeline
```

El agente parte de un directorio de candidato vacío. `node infra/stage.mjs` copia los fuentes y usa los tres bloqueos de `infra/candidate`. Gradle selecciona las correcciones con `-Pcandidate`. El histórico conserva sus ficheros originales. El código Angular se empaqueta dentro del JAR antes de crear la imagen. El ensayo temporal usa 18445 y elimina su propio volumen. En la promoción la imagen se identifica por commit y se comprueba su ID local. La prueba de inicio de sesión y consulta de saldos utiliza la imagen candidata en el proyecto temporal. Antes de actualizar el servicio persistente se crea una copia privada y se verifica su catálogo con pg_restore. Se comprueban salud, ruta interna, rechazo sin credenciales y saldos en una transacción de solo lectura. La reversión de imagen requiere el mismo historial Flyway.

Después de un pipeline satisfactorio, fuera de una ejecución de Jenkins, `wsl.exe -d DriveFlow-CI -u runner -- bash infra/test-promotion.sh` prepara una copia desechable del control de despliegue con un identificador de imagen incorrecto. Verifica que se rechaza antes de tocar la demo y que los identificadores de imagen y contenedor siguen intactos.

El perfil histórico usa PostgreSQL 17.10 y el perfil de ensayo de despliegue usa las imágenes locales parcheadas en compose.demo.yaml con volumen independiente. El pipeline construye la misma aplicación, escanea la imagen final, el repositorio y PostgreSQL y conserva el SBOM. Un hallazgo bloqueante impide avanzar al ensayo de promoción. [Auditoría y resultados de entrega](evidencias/P10/entrega.md).

## Documentos de la demo

- [Estado, fases y aceptación](../ESTADO.md).
- [Contrato OpenAPI](../openapi.yaml) y [modelo relacional](../db/modelo.mmd).
- [Matriz de permisos](evidencias/P03/pruebas.md) y [conciliación de auditoría](evidencias/P10/conciliacion.md).
- [Control negativo independiente de Jenkins](evidencias/P10/negativo.md).
- [Carrera de dos alumnos](evidencias/P05/carrera.md).
- [Versiones y excepciones del perfil](08_versiones.md).
- [Decisión de concurrencia](decisiones/agenda.md) y [registro de validación asistida](ia/validacion.md).
