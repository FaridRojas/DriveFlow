# Integración local de DriveFlow en este equipo

El motor Docker, sus volúmenes, Jenkins y SonarQube viven en la distribución WSL 2 **DriveFlow-CI** del usuario de Windows. El directorio físico está bajo `%LOCALAPPDATA%\DriveFlow\ci\linux`. Ubuntu sigue siendo la distribución predeterminada. Evitar copiar o editar el disco virtual mientras esté activo. El repositorio y los datos del entorno se respaldan por separado.

## Desde PowerShell en la raíz de DriveFlow

| Comando | Efecto |
| --- | --- |
| `./infra/driveflow-ci/entorno.ps1 estado` | Consulta el motor, el agente, los trabajos y el estado de SonarQube. |
| `./infra/driveflow-ci/entorno.ps1 iniciar` | Después de un reinicio, levanta los servicios y deja abierta una sesión de WSL. Esperar a que el estado sea UP. |
| `./infra/driveflow-ci/entorno.ps1 probar` | Ejecuta DriveFlow-Entorno con PostgreSQL efímero y BD01 a BD10. |
| `./infra/driveflow-ci/entorno.ps1 pipeline` | Lanza Jenkins para la última revisión confirmada de codex/driveflow. |
| `./infra/driveflow-ci/entorno.ps1 registro` | Muestra el registro del último trabajo de DriveFlow. No compartir sin revisar. |
| `wsl.exe -d DriveFlow-CI -u runner -- docker ps` | Muestra los contenedores del motor local. |
| `wsl.exe -d DriveFlow-CI -u runner -- docker compose version` | Comprueba el complemento Compose. |

El lanzador local `df-ci` sirve por Git de solo lectura la rama confirmada durante la ejecución en el puerto 19418 de la interfaz local. Usar el lanzador para cada ejecución. El botón de Jenkins por sí solo no inicia ese origen temporal. Las modificaciones sin commit no se incluyen. Si cambia la carpeta del repositorio, ajustar el origen en `/usr/local/sbin/df-ci` y en `/opt/jenkins/Smoke.groovy`. Mantener el equipo encendido durante el trabajo. Para detener el entorno cuando ya no haya tareas activas, detener primero los servicios con `wsl.exe -d DriveFlow-CI -u root -- systemctl stop driveflow-agent driveflow-jenkins driveflow-sonar docker docker.socket containerd`. Luego usar `wsl.exe --terminate DriveFlow-CI`. Evitar apagar todas las distribuciones.

## Acceso y seguridad

- [Jenkins](http://127.0.0.1:18081/) usa el usuario local `driveflow`. La contraseña inicial está en `/var/lib/jenkins/admin.pass` dentro de DriveFlow-CI, con permisos privados.
- [SonarQube](http://127.0.0.1:19000/) usa el usuario `admin`. Se reemplazó la contraseña predeterminada y la nueva está en `/root/driveflow-sonar.pass` dentro de la distribución. Usa almacenamiento embebido para evaluación local.
- El propietario puede consultar privadamente el archivo correspondiente en su consola de WSL como administrador de la distribución. No enviar esas contraseñas al chat, repositorio, informes ni capturas. Las credenciales de análisis de Jenkins se limitan por proyecto. Usar `driveflow-sonar` para la aplicación y `driveflow-entorno-sonar` para las pruebas del entorno.
- El controlador tiene cero ejecutores. El agente Linux `df-agent` lleva la etiqueta `driveflow-linux`, usa la cuenta `runner` y un único ejecutor. Tiene acceso al socket local de Docker. Limitarlo a código de confianza de este proyecto. No ejecutar cambios externos sin revisión. Se reutiliza el agente entre trabajos y deben aislarse los recursos de cada ejecución.
- No publicar estos servicios ni el puerto de Docker en la red. La máquina tiene un límite de memoria de WSL de 5 GB. Ejecutar las pruebas y los navegadores de forma secuencial.

## Perfiles de contenedores

Los perfiles históricos siguen documentados en [versiones](../../docs/08_versiones.md). Para ensayo local con parches se prepararon las imágenes opcionales `driveflow/postgres:17.12-local` y `driveflow/java:21-demo`. La primera ejecuta PostgreSQL con usuario sin privilegios. La segunda incluye curl para la prueba de salud y se usa como imagen base del Dockerfile de la aplicación. Son posteriores al corte histórico. No reutilizar volúmenes de otra instalación ni saltar controles de seguridad. Desde una consola de DriveFlow-CI en el repositorio se pueden reconstruir con los siguientes comandos.

```bash
docker build -f infra/driveflow-ci/postgres-demo.Dockerfile -t driveflow/postgres:17.12-local infra/driveflow-ci
docker build -f infra/driveflow-ci/java-demo.Dockerfile -t driveflow/java:21-demo infra/driveflow-ci
trivy image --severity HIGH,CRITICAL --exit-code 1 driveflow/postgres:17.12-local
trivy image --severity HIGH,CRITICAL --exit-code 1 driveflow/java:21-demo
```

Las recetas fijan las bases por digest y descargan parches del repositorio de Alpine al reconstruir. Guardar el digest efectivo de cada compilación y repetir los análisis de Trivy, incluyendo la imagen final de DriveFlow. Una base aprobada no garantiza el resultado de sus dependencias.

## Referencias de operación

[Importar una distribución WSL](https://learn.microsoft.com/en-us/windows/wsl/use-custom-distro) · [Docker Engine en Ubuntu](https://docs.docker.com/engine/install/ubuntu/) · [Jenkins desde WAR](https://www.jenkins.io/doc/book/installing/war-file/) · [Separación del controlador](https://www.jenkins.io/doc/book/security/controller-isolation/) · [Requisitos Linux de SonarQube](https://docs.sonarsource.com/sonarqube-community-build/server-installation/pre-installation/linux)
