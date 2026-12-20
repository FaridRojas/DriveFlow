# Compatibilidad y accesibilidad técnica

[Jenkins #10](http://127.0.0.1:18081/job/DriveFlow/10/) de 0dd5bc6, 20 de diciembre de 2026. Registro de la ejecución iniciada con `wsl.exe -d DriveFlow-CI -u root -- /usr/local/sbin/df-ci`. El perfil temporal de Compose en 18445 ejecutó secuencialmente Playwright, la prueba de canal, [check-accessibility.mjs](../../../frontend/check-accessibility.mjs) y [check-windows.mjs](../../../frontend/check-windows.mjs). Todos terminaron con salida 0. Los datos eran ficticios y la instalación se eliminó al terminar el ensayo.

| Navegador | Anchos | Recorridos E2E | Estados examinados | Infracciones automáticas |
|---|---|---:|---:|---:|
| Chromium | 360, 768, 1440 | 9 | 27 | 0 |
| Firefox | 360, 768, 1440 | 6 | 27 | 0 |

Los 15 recorridos duraron 45,4 s. Cubren reserva y cancelación, agendas, informe, acceso a catálogos, recarga de fecha y transmisión del alumno y filtro de vehículo de administración. Los tres adicionales en Chromium corresponden a dos tamaños de captura y una carrera con dos sesiones en escritorio. [Artefactos del trabajo](http://127.0.0.1:18081/job/DriveFlow/10/artifact/build/candidate/evidence/).

Se examinaron nueve estados por configuración con axe-core 4.12.1 y las etiquetas WCAG 2.0, 2.1 y 2.2 de nivel A y AA disponibles. Incluyen acceso, inicio del alumno, horarios, confirmación, agenda del instructor, asistencia, agenda administrativa, indicadores y conflicto de bloqueo. [Registro de los 54 estados](accessibility.txt). Se probaron acceso mediante teclado, foco visible, revisión y vuelta de una reserva, observación larga y aviso de cinco notas pendientes con role alert. Se verificó el conflicto de teoría en role status y la conservación del motivo. Se usaron también selección y llenado automatizados para configurar el bloqueo. Se verificaron etiquetas y ancho sin desbordamiento horizontal del documento.

## Contraste y revisión visual

El muestreo adicional de estilos calculados incluyó 5.141 comprobaciones de texto o campos sobre fondos sólidos. El mínimo fue 5,66 a 1. En los seis inicios de alumno, axe dejó sin resolver la regla de contraste de Próxima clase por su fondo decorativo. Se conservaron esos seis resultados incomplete. La ilustración ocupa los 8 rem inferiores y el contenido tiene una reserva inferior de 8,5 rem. Se revisó la [captura de escritorio](inicio-10.png) y se calculó la relación de luminancia de los pares de color declarados en [styles.scss](../../../frontend/src/styles.scss). Blanco sobre #123a36 da 12,47 a 1 y #103c35 sobre #c8ef89 da 9,40 a 1.

En la [captura móvil](cruce.png) se ven tanto el aviso de la teoría ocupada como el intervalo y el motivo introducido. En la [captura de jornadas](jornadas.png) se ven los cuatro turnos y el aviso de dos cruces. El ensayo incluye la [recarga tras el rechazo](windows.txt).

## Alcance

Las comprobaciones cubren esos recorridos y tamaños. Queda fuera la evaluación especializada con lectores de pantalla, ampliación y navegación asistida en dispositivos físicos, y la revisión humana de todos los criterios WCAG. Este informe no certifica conformidad AA. La [aprobación manual comunicada por el usuario](../P11/reporte-usuario.md) corresponde a la guía de uso. El [ensayo de rendimiento](carga.md) se realizó por separado con el perfil Windows y conserva las fechas y versiones de esa ejecución.
