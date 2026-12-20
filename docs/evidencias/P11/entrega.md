# Instalación y revisión del 20 de diciembre de 2026

## Qué se instaló

El candidato Spring Boot 4.1.0 empaqueta Angular en el mismo JAR. El proceso del contenedor corre como UID 10001. La API usa df_app con permisos de negocio y Flyway utiliza la cuenta de migraciones. PostgreSQL no publica el puerto al anfitrión. Solo se abre 127.0.0.1:18446 para la demo, con un certificado local autofirmado para localhost y 127.0.0.1. [Acceso y cuentas](../../../README.md).

El primer arranque de [Jenkins #5](http://127.0.0.1:18081/job/DriveFlow/5/) sobre 6043fb4 creó el volumen de demo driveflow-approved_pgdemo. El ensayo temporal había usado otro volumen recién creado y aplicó las cuatro migraciones. Al finalizar, la prueba de acceso y saldos y `./infra/demo.ps1 salud` devolvieron 0. El escaneo y el identificador de imagen se conservan en [el informe de entrega](../P10/entrega.md). El perfil histórico de Windows quedó detenido. El script de control de la demo no modifica las herramientas instaladas.

## Repetición de la instalación

Usar el [agente aislado](../../../infra/driveflow-ci/README.md) y desde la raíz ejecutar `wsl.exe -d DriveFlow-CI -u root -- /usr/local/sbin/df-ci`. El servicio Git de solo lectura sirve el último commit confirmado de codex/driveflow al agente. El pipeline elimina exclusivamente su candidato e informes previos, vuelve a copiar los fuentes y reinstala con npm ci. Crea el esquema en Testcontainers y de nuevo en Compose con un volumen propio de cada ensayo. La primera instalación de la demo requiere las imágenes de ejecución preparadas en DriveFlow-CI. En un equipo sin esa distribución se puede reproducir el perfil Windows con los scripts de la [guía de arranque](../../../README.md).

En Windows se ejecutó también `git archive` de d0e798b en un directorio nuevo, build/from-git-d0e798b. Allí `node infra/stage.mjs` devolvió 0. La comparación SHA-256 confirmó igualdad de baseline/frontend/package-lock.json con el lock histórico, V1 con la migración de Flyway y ambos locks del candidato con sus copias en el árbol de compilación. Esta comprobación fue independiente de la instalación completa realizada por Jenkins.

## Prueba de aceptación local

`node frontend/check-demo.mjs` con Chromium desde Windows y las variables del README devolvió 0 sobre la demo de 6043fb4. Verificó los tres perfiles a 360 px, redirección del estudiante ante un enlace administrativo, disponibilidad automática, recarga del filtro de estado, indicadores y anchura. Abrió otra pestaña de cada perfil, salió en la primera y comprobó que recargar la segunda solicitara acceso. El recorrido conserva las clases iniciales.

## Recorrido de tres minutos

1. Durante 45 segundos, entrar con dos estudiantes y elegir la misma práctica automática. Mostrar disponibilidad semanal y hora de Bogotá.
2. Durante un minuto, confirmar ambas, contrastar los avisos y mostrar el cambio rechazado de [P06](../P06/pruebas.md). Los resultados de la [carrera grabada](../P05/carrera.md) son reproducibles en la instalación de ensayo.
3. Durante 45 segundos, abrir la práctica terminada del alumno 7 con docente-2, cerrar con sus cinco notas y verificar el avance del titular.
4. En los 30 segundos finales, mostrar la puerta de calidad, los informes de Trivy y la diferencia entre el primer plan SQL y V4 en [P09](../P09/carga.md).

La comprobación de dos pestañas extendió este recorrido. Cada pestaña renovó la sesión con la cookie compartida. Al salir de la primera, la segunda redirigió a la pantalla de acceso tras recargar. Se comprobó en alumno, instructor y administración.

La validación de 87de2e7 amplió el recorrido de administración con el filtro por vehículo e incluyó la persistencia de la fecha y la transmisión del estudiante. El [detalle de Playwright](../P09/carga.md) conserva también el resultado de la revisión previa. En Windows, `./gradlew.bat --version` desde el directorio backend descargó Gradle 9.6.0 con el hash del wrapper, ejecutó con Temurin 21.0.12 y devolvió 0.

## Primer cierre de la mañana

La revisión instalada entonces fue 87de2e7. La [ejecución 8](http://127.0.0.1:18081/job/DriveFlow/8/) y los [controles de promoción](../P10/entrega.md) pasaron. Con la actualización en ejecución se repitieron `./infra/demo.ps1 estado`, `./infra/demo.ps1 salud`, `node infra/check-roles.mjs`, `node frontend/check-demo.mjs` y `node frontend/check-accessibility.mjs` desde Windows. Todos devolvieron 0. Se verificaron de nuevo las 105 lecturas, los tres accesos, la revocación tras recargar otra pestaña, las ocho vistas a 360 px y contraste mínimo de 5,66 a 1 en la muestra. El perfil Windows quedó detenido. [Ver limitaciones y matriz](../../../ESTADO.md).


## Actualización de las 15:59 de Bogotá

[Jenkins #10](http://127.0.0.1:18081/job/DriveFlow/10/) instaló 0dd5bc6 con las correcciones de flota de 47eb913. Se comprobaron la copia privada, el volumen y la huella de la base, la identidad de la imagen, los recursos y la salud TLS. [Detalle técnico](../P10/entrega.md). El ensayo de accesibilidad se ejecuta ahora solo en Compose temporal. La [confirmación manual del usuario](reporte-usuario.md) corresponde a la guía inicial y se conserva por separado.
