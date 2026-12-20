# Verificación local de la infraestructura

Fecha de la prueba inicial del entorno, 20 de diciembre de 2026. Se conservan por separado los controles del entorno y los de cada versión del producto. Ver [salidas capturadas](controles.txt), [comandos de operación](../../../infra/driveflow-ci/README.md) y [lista de complementos](../../../infra/driveflow-ci/plugins.lock).

| Control | Resultado observado |
| --- | --- |
| Aislamiento | Ubuntu 24.04.4 importado como DriveFlow-CI. Se verificaron firma y checksum de la base y se utilizó el repositorio firmado de Docker. Se conserva la instalación Ubuntu del propietario. |
| Docker | Arranque real de hello-world, PostgreSQL 17.10, Docker Compose 5.2.0, Buildx y prueba de usuario de PostgreSQL sin privilegios. |
| Jenkins | [DriveFlow-Entorno #1](http://127.0.0.1:18081/job/DriveFlow-Entorno/1/) terminó en SUCCESS, con cero ejecutores en el controlador, un agente Linux separado y prueba SQL en base efímera. El controlador y el agente conservan su configuración. |
| Playwright 1.62.1 | Chromium 151.0.7922.34 y Firefox 153.0 abrieron la página de acceso local de Jenkins y encontraron un control de contraseña en cada navegador. Los recorridos del producto se ejecutan aparte. |
| SonarQube | SonarScanner 8.1.0.6389 analizó un archivo JavaScript real del proyecto en el [proyecto de control](http://127.0.0.1:19000/dashboard?id=driveflow-entorno). El servidor aceptó el informe y aprobó la puerta de calidad de esa prueba. [DriveFlow](http://127.0.0.1:19000/dashboard?id=driveflow) dispone de credencial y resultados propios. |
| Trivy | Se descargaron la BD de vulnerabilidades y la de Java. Los recuentos corresponden a los informes filtrados por riesgo alto o crítico de cada imagen base en ese momento. No constituyen una aprobación de la imagen final ni de todas las bibliotecas. |
| Aplicación | [El primer pipeline](http://127.0.0.1:18081/job/DriveFlow/1/) de la revisión c919912 falló al interpretar la etiqueta junto con el digest en Testcontainers. La repetición Linux con la referencia por digest corregida pasó cuatro pruebas, sin omisiones. [Último resultado del producto](http://127.0.0.1:18081/job/DriveFlow/lastBuild/). |

La receta histórica de PostgreSQL debe quedar aislada. El escaneo inicial de su imagen emitió una advertencia de metadatos incompletos. Los recuentos registran las detecciones informadas y no equivalen a vulnerabilidades únicas. Para la demo se prepararon imágenes locales separadas con parches posteriores al corte de julio. La integración final debe analizar las imágenes que efectivamente ejecute.
