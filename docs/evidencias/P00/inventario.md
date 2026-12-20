# P00 · Inventario de arranque

Directorio exclusivo DriveFlow. Rama local codex/driveflow. La carpeta FCV se conserva fuera de este repositorio. Se verificó la integridad del ZIP y sus 17 archivos editables coinciden byte a byte con la copia entregada.

| Componente | Encontrado | Acción |
|---|---|---|
| Máquina de desarrollo | Windows x64, 12 procesadores lógicos, 16 GB de RAM y alrededor de 46 GiB libres | Mantener recursos acotados para permitir el trabajo del usuario |
| Git | 2.40.1.windows.1 del anfitrión | Herramienta de arranque. Usar la versión objetivo aislada al validar el perfil histórico |
| Node | 20.18.0 global, 24.18.1 local confirmado | Utilizar 24.18.1 en el proceso, sin tocar el PATH global |
| npm | 11.19.0 aislado confirmado | Ejecutar con Node 24.18.1 y el lock incluido |
| Java | 25.0.1 global | Obtener el JDK 21.0.12 objetivo de forma local |
| Gradle | No encontrado en PATH | Preparar el wrapper 9.6.0 y validar su hash |
| PostgreSQL | 17.10 local confirmado, psql no encontrado en PATH | Inicializar una instancia de pruebas nueva de acceso local y usar JDBC. Verificar btree_gist |
| Docker y Compose | Docker no está en PATH ni en la ruta habitual de Desktop | Verificar alternativas locales. No atribuir resultados a Testcontainers ni Compose sin ejecutarlos |
| Jenkins | No encontrado en PATH ni en su ruta habitual | Preparar Jenkinsfile. Validar de forma aislada cuando sea posible |

Recursos de la validación anterior disponibles al realizar el inventario, bajo %TEMP%\df-plan-validacion-d6bf67. Los binarios Node están en node-v24.18.1-win-x64, npm en npmbin\node_modules\npm\bin\npm-cli.js y PostgreSQL en pg\bin. Son temporales. No depender de esas rutas para la entrega ni utilizar el clúster, las credenciales o las aplicaciones de pruebas anteriores. Mantener todas las credenciales nuevas fuera de OneDrive.

La verificación de compatibilidad, versiones de imágenes, plugins, dependencias y controles de servicio continúa durante las fases correspondientes.

Registro de arranque del 2026-12-20T02:50:52.0893711-05:00.

2026-12-20T02:56:15.4853793-05:00 — Temurin 21.0.12+8 (Adoptium, ZIP comprobado contra SHA-256 de la API), Gradle 9.6.0 (suma en wrapper), Node 24.18.1, npm 11.19.0 y PostgreSQL EDB 17.10 en %LOCALAPPDATA%\DriveFlow. Clúster nuevo con SCRAM en 127.0.0.1:55439. Git anfitrión 2.40.1.windows.1. Docker y Jenkins ausentes del PATH Windows. DriveFlow-CI en preparación por separado.


Se completó el inventario con [los controles de DriveFlow-CI](../entorno-ci/README.md) y el [lock de extensiones](../../../infra/driveflow-ci/plugins.lock). Git Linux 2.55.0, Docker 29.7.1, Compose 5.2.0, Jenkins 2.568.1, Trivy 0.72.0 y SonarScanner 8.1.0.6389. WSL tiene un límite de 5 GB. El agente es persistente y trabaja con un solo ejecutor. Los directorios de candidato e informes se recrean en cada ejecución. Windows usa Git anfitrión solo para gestionar la copia independiente.
