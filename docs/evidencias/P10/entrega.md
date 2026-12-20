# Ensayos de entrega del 20 de diciembre de 2026

[Jenkins DriveFlow #1](http://127.0.0.1:18081/job/DriveFlow/1/) falló en la integración por la interpretación de una referencia con etiqueta y digest en Testcontainers 2.0.5. La corrección usa el repositorio oficial con digest y declara la compatibilidad PostgreSQL. En WSL la prueba arrancó una instancia real, validó Flyway dos veces y ejecutó BD01 a BD11. El ensayo de API en otra instancia nueva pasó reservas, carrera, reversión de cambio, cierre, progreso, perfiles, catálogos y canal en vivo. JaCoCo registró 279 líneas ejecutadas de 310 en esa revisión.

[Jenkins DriveFlow #2](http://127.0.0.1:18081/job/DriveFlow/2/) usó el commit db61f85. Superó compilación, pruebas con Testcontainers, calidad y construcción de la imagen. Trivy bloqueó la promoción con 12 hallazgos HIGH y 7 CRITICAL en el repositorio y 6 HIGH y 7 CRITICAL en el JAR empaquetado. Los componentes detectados en la aplicación fueron Tomcat embebido 11.0.22, Spring MVC 7.0.8 y Jackson 3.1.4. La base parcheada de PostgreSQL no tuvo hallazgos altos ni críticos en ese informe. El inventario histórico de PostgreSQL 17.10 registró 82 altos y uno crítico. Los tres informes de candidato y el histórico registraron cero secretos. Jenkins archivó el SBOM y los informes locales. Estos conteos corresponden a la base de avisos utilizada en esa ejecución.

La aplicación del perfil solicitado queda limitada a la demo local. La puerta permanece activa. Una promoción requiere un candidato con las dependencias corregidas, revisión de los hallazgos y una ejecución satisfactoria de las puertas.

## Recuperación

`./infra/restore-check.ps1` terminó con salida 0. Creó df_restore_68ce0d3f7470 con pg_restore en una transacción. Duración 5,45 s. Recuento de 25 usuarios y 14 reservas. Las horas prácticas asistidas/reservadas/libres fueron 1/1/198 y las teóricas 0/1/79. Las sumas de comprobación y estados de las migraciones V1 y V2 coincidieron. El origen continuó en su base y puerto. La bitácora registra también los ensayos posteriores.


## Reanudación del 20 de diciembre de 2026

Jenkins #3 sobre 70707e5 pasó las pruebas Angular, Java y Testcontainers. SonarQube rechazó el candidato por cobertura nueva de 58 % y 59 observaciones. La imagen no se promovió. Se mantienen los umbrales y se amplían las pruebas.

`./infra/restore-check.ps1` devolvió 0 en Windows. En 3,71 s restauró en df_restore_47fb38b9e191 y comparó 26 usuarios, 37 reservas y las cuatro migraciones correctas. Saldos en orden completadas, reservadas, disponibles. Práctica 2, 3, 198. Teoría 0, 1, 79. Checksums V1 a V4 iguales en origen y copia (-1771130691, 548692488, 1360246159, -224571438).


El job #4 del commit c4fb648 mantuvo el bloqueo por cinco observaciones de SonarQube aun con cobertura de 82,3 %. Se extrajeron funciones, se corrigió el ciclo de inicio de Angular y se asignaron los escenarios de Playwright a sus proyectos de navegador. El job #5 de 6043fb4 pasó la puerta de calidad con 83,7 % de cobertura en código nuevo, cero observaciones nuevas y 0 % de duplicación nueva.

El escaneo de #5 dio 0 secretos y 0 hallazgos HIGH/CRITICAL en candidato, imagen final y PostgreSQL de demo. El repositorio completo conserva 19 detecciones HIGH/CRITICAL y la imagen PostgreSQL histórica 83. Se mantienen en los informes. Durante el escaneo se advirtió de metadatos incompletos de CVE-2026-155441 y del ciclo de soporte de Alpine 3.25. Estos resultados describen la base disponible en la fecha del ensayo.

[Jenkins #5](http://127.0.0.1:18081/job/DriveFlow/5/) terminó en SUCCESS. Se desplegó desde 6043fb4 la imagen local sha256:82ced37ab24893a0ec6971b2588385c233d59b4d6ca790ae194b42b7d3bb6b7e. Pasaron 29 pruebas Vitest, las pruebas JUnit, 943 de 972 líneas Java cubiertas y 5 de 5 funciones de reserva, 10 lotes por modalidad y 15 pruebas Playwright en 37,6 s. Se comprobó la ruta profunda, el acceso y los saldos. Los contenedores de ensayo se eliminaron y el proyecto independiente driveflow-approved quedó saludable en 127.0.0.1:18446. La API Windows se detuvo con su propio pg_ctl.

## Actualización de una demo existente

[Jenkins #6](http://127.0.0.1:18081/job/DriveFlow/6/) de d0e798b terminó en SUCCESS. El identificador local de la imagen activa coincidió con el registrado antes del escaneo, sha256:a25b5d7f38483de32e8c4be5f7aeacaab2049f571b409d42511d306c6ba42dd1. SonarQube midió 84,0 % de cobertura nueva, ninguna observación nueva y cero duplicación nueva. JUnit reportó cinco pruebas sin omisiones ni errores y Vitest 29. JaCoCo contabilizó 943/972 líneas y booking.ts 5/5 funciones.

Trivy registró 0 secretos y 0 detecciones HIGH/CRITICAL para la aplicación empaquetada, el árbol candidato y PostgreSQL de demo. Los 19 hallazgos del repositorio están en los manifiestos históricos (13 en backend y tres en cada lock npm, fuente y baseline). La imagen histórica de PostgreSQL registró 83. [Informes y SBOM](http://127.0.0.1:18081/job/DriveFlow/6/artifact/reports/).

El ensayo temporal sobre PostgreSQL 17.12 pasó la contención, los 15 recorridos Playwright en 42,4 s y la prueba de teclado. El navegador se sincronizó en 122 ms y usó HTTP en 30.200 ms tras seis intentos de reconexión. En 2 segundos pg_restore reconstruyó df_restore_6. Se compararon 25 usuarios, 39 reservas, cuatro migraciones y saldos de práctica 2/4/196 y teoría 0/1/79. Cero prácticas huérfanas y cero saldos negativos. El volumen temporal se eliminó al terminar. Antes de actualizar la demo persistente quedó una copia privada del 20 de diciembre a las 15:57:40 UTC. Se verificó su catálogo con pg_restore. La validación desde Windows confirmó salud TLS y acceso en los tres perfiles.

## Registro de escaneo de la revisión 1d05334

La etapa de seguridad de [Jenkins #7](http://127.0.0.1:18081/job/DriveFlow/7/) pasó. El [extracto de los informes](trivy-7.json) contiene la huella SHA-256 de cada informe y el inventario de las detecciones HIGH y CRITICAL del histórico. El SBOM CycloneDX enumeró 178 componentes. La comprobación de secretos se realizó sobre el repositorio completo. No se detectaron secretos ni hallazgos HIGH o CRITICAL en el candidato, la imagen de aplicación ni la base de demo. El repositorio con los locks originales dio 12 HIGH y 7 CRITICAL y la imagen PostgreSQL anterior 82 HIGH y 1 CRITICAL. Los [informes completos](http://127.0.0.1:18081/job/DriveFlow/7/artifact/reports/) permanecen en el Jenkins local.

La calidad de #7 pasó con cobertura nueva de 84,1 %. La ejecución se detuvo después de que Playwright registrara el primer timeout de 60 s en Docente y administración. El selector textual exacto de Vehículo no coincidía con la etiqueta que envolvía a las opciones. Se reprodujo en Chromium con el frontend compilado y la API aprobada. El selector por rol combobox y nombre accesible exacto encontró un único elemento y se verificó en él la persistencia tras recargar. Se interrumpieron las repeticiones restantes del proceso Playwright, con salida 130. Jenkins terminó en FAILURE, ejecutó la limpieza del ensayo y mantuvo la revisión d0e798b. Se conserva este resultado aunque se repita la validación completa.

## Versión instalada el 20 de diciembre de 2026 a las 11:10 de Bogotá

[Jenkins #8](http://127.0.0.1:18081/job/DriveFlow/8/) de 87de2e7692aaf4a1c83e0399604a498906349c2f finalizó en SUCCESS. El comando `wsl.exe -d DriveFlow-CI -u root -- /usr/local/sbin/df-ci` devolvió 0. La etiqueta de la demo corresponde a ese commit. Las confirmaciones posteriores añaden evidencias, documentación y controles de verificación independientes.

| Control | Resultado |
|---|---|
| Angular | 30 pruebas Vitest aprobadas. 5/5 funciones de booking.ts |
| Java | JUnit, PostgreSQL real y JaCoCo. 943/972 líneas cubiertas |
| SonarQube | 84,1 % de cobertura nueva, 0 % de duplicación nueva y 0 observaciones nuevas |
| Trivy | [Resumen y hashes de los siete informes](trivy-8.json). 178 componentes en el SBOM. Cero detecciones HIGH/CRITICAL en candidato y ambas imágenes, cero secretos detectados. Histórico 19 en manifiestos y 83 en PostgreSQL |
| Concurrencia y navegación | 10 lotes por modalidad, una alta por lote y 19 conflictos. 15 casos Playwright en 42,1 s |
| Actualización en vivo | 133 ms con canal. Respaldo HTTP en 30.167 ms tras 6 intentos. Teclado, reconexión y salida correctos |
| Recuperación | df_restore_8 en 2 s. 25 usuarios y 39 reservas. Práctica 2/4/196, teoría 0/1/79. V1–V4 coincidentes, 0 prácticas huérfanas y 0 saldos negativos |
| Promoción | Respaldo de la demo a las 16:09:58 UTC. Contenedores saludables. Servicio limitado a 127.0.0.1:18446 |

El ID de imagen de #8 fue sha256:c19d783bee7a9928316403d8418cc447724bd2d9bc2cb9be219cc5289d0b2c9b. El control posterior `wsl.exe -d DriveFlow-CI -u runner -- bash infra/test-promotion.sh` presentó un identificador incorrecto a una copia del script de promoción en un directorio temporal. El despliegue se negó con código 1 y el ensayo terminó en 0. Tanto el contenedor en ejecución como la imagen conservaron sus identificadores. Esto complementa el bloqueo real de #7. En esa ejecución aún no se había ensayado otra rama. El lanzador local toma exclusivamente codex/driveflow. No se simuló un fallo posterior a una migración incompatible.


## Revisión técnica de la tarde del 20 de diciembre de 2026

Se ejecutó el [control negativo en una rama independiente](negativo.md). Una sola aserción de JUnit bloqueó la promoción. El trabajo DriveFlow continuó en #8 y la demo presentó la misma identidad y salud antes y después. Las ejecuciones de integración se lanzaron desde PowerShell en la raíz con `wsl.exe -d DriveFlow-CI -u root -- /usr/local/sbin/df-ci`.

[Jenkins #9](http://127.0.0.1:18081/job/DriveFlow/9/) sobre 41b91c8 terminó en FAILURE con salida 1. Las pruebas de servicio y 41 pruebas Angular pasaron. SonarQube rechazó dos literales repetidos y la complejidad de la preparación de campos del catálogo. El commit 0a60807 extrajo los nombres de columna y separó la validación de enteros. Las pruebas posteriores de navegador se hicieron con una imagen de diagnóstico aislada sin promoción.

[Jenkins #10](http://127.0.0.1:18081/job/DriveFlow/10/) tomó 0dd5bc661dd573d1e0d3032dbf552d06f955ac3a, descendiente de 47eb913. El checkout de integración excluye la rama del fallo deliberado.

| Control | Resultado |
|---|---|
| Angular | 41 pruebas en 5 archivos, 11 de catálogos. 5 de 5 funciones de reserva |
| Java y PostgreSQL | 3 reglas JUnit y 2 pruebas de integración con Testcontainers. 996 de 1020 líneas en JaCoCo |
| Permisos | 47 operaciones protegidas por 6 identidades. [Detalle de las respuestas](../P03/pruebas.md) |
| Auditoría | [Las 83 transacciones](conciliacion.md) cuadraron, incluidas las 52 fechas y el recordatorio. Se confirmó de nuevo en el XML de ServiceIT de #10 |
| SonarQube | PASSED. 86,9 % de cobertura en código nuevo, 0 % de duplicación nueva y 0 incidencias nuevas |
| Trivy | [Extracto con huellas](trivy-10.json) de los [siete informes](http://127.0.0.1:18081/job/DriveFlow/10/artifact/reports/). SBOM de 178 componentes. Cero detecciones HIGH o CRITICAL en el candidato y las imágenes de aplicación y PostgreSQL de demo. Cero secretos detectados |
| Riesgo histórico | El escaneo completo del repositorio mantiene 12 HIGH y 7 CRITICAL en las dependencias originales. PostgreSQL 17.10 mantiene 82 HIGH y 1 CRITICAL. Se preservan en las pruebas aisladas |
| Concurrencia y navegadores | Diez lotes de veinte usuarios por modalidad. Una alta por lote. Los 15 recorridos pasaron en 45,4 s. [Accesibilidad y jornadas](../P09/accesibilidad.md) |
| Sincronización | Navegador actualizado en 131 ms. Respaldo HTTP en 30.223 ms tras seis intentos de reconexión |
| Recuperación desechable | [df_restore_10](restore-10.txt) en 2 s. Coincidieron 26 usuarios, 39 reservas, práctica 2/4/196, teoría 0/1/79 y V1–V4. Cero prácticas huérfanas y cero saldos negativos |

## Promoción y preservación de la demo

#10 concluyó en SUCCESS con salida 0. El 20 de diciembre de 2026 a las 15:59:24 de Bogotá, antes de reemplazar la aplicación, se generó y comprobó el catálogo de `backup-20261220T205924Z.dump` de 72.287 bytes en el directorio privado de runner, fuera de OneDrive. No se restauró, vació ni sustituyó el volumen de la demo. El ejercicio de recuperación usó exclusivamente PostgreSQL temporal.

El contenedor de PostgreSQL 0eef0d4cefecff2dd800def4a98b6d970165d1a71af06321877dcec735658bd3 y el volumen driveflow-approved_pgdemo se conservaron. Se verificó la [huella de 14 tablas](huella.sql) en modo de solo lectura con el rol de la aplicación, sin sesiones ni hash de contraseña. Antes, a las 15:53:54, y después, a las 15:59:57, se obtuvieron las mismas 226 filas y SHA-256 ced1a6523887f63afd835f750ad77758b952ad93a97205cda1a065e343d7612d. La medición describe esos dos instantes. La huella puede cambiar cuando se usa la demo.

```powershell
Get-Content docs/evidencias/P10/huella.sql -Raw | wsl.exe -d DriveFlow-CI -u runner -- docker exec -i driveflow-approved-postgres-1 psql -XAtq -U driveflow -d driveflow -v ON_ERROR_STOP=1
./infra/demo.ps1 estado
./infra/demo.ps1 salud
```

Ambos contenedores estaban saludables. La etiqueta de aplicación y el archivo privado current coincidieron con 0dd5bc661dd573d1e0d3032dbf552d06f955ac3a. El ID Docker coincidió con reports/image-id.txt, sha256:5d5c16ba7b1691672e1cb8e28cbd1625730abec98e23f2d46b217fb69deeec60. Los seis recursos JS y CSS servidos por TLS coincidieron byte a byte con la compilación del agente. GET /api/v1/me sin credenciales devolvió 401. Las pruebas de autenticación, escrituras y sesiones se hicieron en la instalación temporal antes de promocionar.
