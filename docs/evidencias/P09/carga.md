# Concurrencia, navegadores y carga

El ensayo de 20 estudiantes ejecutó diez lotes por modalidad con datos sintéticos. Cada lote lanzó 20 peticiones a la vez. Se observaron una respuesta 201 y 19 conflictos 409 en cada uno de los 20 lotes. El ganador canceló antes del siguiente lote. Ejecutar `node infra/test-contention.mjs` contra la demo para repetir.

Playwright 1.62.1 ejecutó dos recorridos en cada combinación de Chromium 151.0.7922.34 y Firefox 153.0 con 360, 768 y 1440 px. Resultado inicial 12 aprobados, duración 1,2 min. Incluyó reserva y cancelación, navegación de tres perfiles, recarga y comprobación de anchura de documento.

La primera carga usó una base separada con 10.000 reservas históricas. API local con afinidad a cuatro procesadores lógicos y heap máximo de 384 MiB, PostgreSQL del proyecto y otras tareas de desarrollo concurrentes. El anfitrión no tuvo un límite conjunto de 8 GB. Veinte clientes, un minuto de calentamiento y cinco de medición. En 3.236 lecturas el p95 fue 1.764 ms. En 319 altas el p95 fue 862 ms. Hubo cinco conflictos esperados y cero errores inesperados. No se alcanzaron los objetivos iniciales.

El plan mostró 1.890.378 filas descartadas por la condición de unión de los dos recursos. V4 separó los dos predicados de exclusión. Sobre la misma base y la misma consulta de siete días, EXPLAIN ANALYZE pasó de 516,48 ms a 9,855 ms usando teacher_busy y car_busy. El ensayo HTTP se repitió tras reconstruir el JAR.


Registro recuperado de df_load_5f6a319aa5.log. En los últimos 300 segundos hasta las 03:22:56, RequestLog midió 13.620 consultas HTTP 200 con p95 de 19 ms y 1.288 reservas 201 con p95 de 91 ms. Hubo 72 conflictos 409 y 1.288 bajas. Es la duración dentro de Spring. La salida de percentiles del cliente se perdió al interrumpirse la sesión.


## Repetición con V4, 20 de diciembre de 2026

`./infra/test-load.ps1` terminó con código 0 sobre la API Windows en 18444, con datos de `infra/load-fixture.sql` en una base nueva. [Medición del cliente](cliente.json) en milisegundos. En 13.606 lecturas, p50 29,04, p95 42,70 y p99 54,48. En 1.323 altas p50 29,65, p95 62,84 y p99 88,63. Hubo 37 conflictos esperados y 0 errores. Se cumplieron los tiempos de RNF03 con la afinidad y el heap indicados. Falta reproducir el límite conjunto de CPU y memoria en contenedores. El ensayo precede a los últimos cambios de cobertura y no identifica un binario de entrega.

## Pantallas verificadas

El 20 de diciembre, en Windows, `npm run e2e` sobre 1318cdb pasó 15 pruebas en 56,4 s, con un worker y sin reintentos. Los dos recorridos por combinación probaron acceso, reserva, cancelación, agenda, recarga, docente y administración. Además se hicieron dos series de capturas y [una carrera en navegador](../P05/carrera.md). La [conciliación grupal](../P07/pruebas.md) y la [prueba de teclado y recuperación](../P08/canal.md) son independientes. No se ha realizado una auditoría humana completa de WCAG.

| Vista | 360 px | 1440 px |
|---|---|---|
| Estudiante | [Móvil](alumno-1-chromium-360.png) | [Escritorio](alumno-1-chromium-1440.png) |
| Instructor | [Móvil](docente-1-chromium-360.png) | [Escritorio](docente-1-chromium-1440.png) |
| Administración | [Móvil](admin-chromium-360.png) | [Escritorio](admin-chromium-1440.png) |

Para eliminar la reutilización de una sesión teórica se ejecutó `node infra/test-lots.mjs` con salida 0 en Windows, el 20 de diciembre. Se crearon diez grupos con una plaza ocupada por un alumno adicional y diez franjas de automático, cada par en un día diferente del 31 de diciembre al 9 de enero. De 400 solicitudes simultáneas por lotes hubo 20 respuestas 201 y 380 conflictos 409. Una comprobación SQL posterior contó cero prácticas planificadas sin reserva vigente, cero saldos negativos y cero pares solapados de docente, vehículo o estudiante. El clúster histórico se detuvo al terminar.

## Teclado, contraste y etiquetas

Sobre la demo d0e798b se ejecutó `node frontend/check-accessibility.mjs` en Chromium a 360 × 850. En la primera ejecución se detectaron dos etiquetas Observación, una en la competencia numérica y otra en el comentario. El selector del test se hizo específico del cuadro de texto. La repetición devolvió 0. El recorrido utilizó teclado para iniciar sesión, seleccionar horario y volver desde la confirmación, abrir la asistencia sin enviarla y consultar indicadores. Se comprobaron el foco de los controles elegidos, la etiqueta de los campos visibles, el ancho del documento y el contraste del texto sobre colores de fondo sólidos. El mínimo fue 5,66 a 1 en las ocho vistas. No se evaluaron todos los estados o fondos compuestos ni lectores de pantalla. No hay certificación de conformidad.

## Protocolo de recursos compartidos

Con el clúster histórico detenido, `./infra/test-load-capped.ps1` crea un proceso hijo de PowerShell para el ensayo. Un Job Object de Windows impone conjuntamente 8 GiB de memoria comprometida y afinidad a cuatro procesadores lógicos. Se comprueba con IsProcessInJob y ProcessorAffinity que pertenecen al grupo el servidor PostgreSQL, Java y el intérprete que inicia el generador. Solo se inicia PostgreSQL en el clúster nuevo de DriveFlow, separado de la demo en WSL. Al finalizar se detienen la API de ensayo y el clúster. El primer intento de arranque usó una ruta de PowerShell no disponible, se corrigió tomando la ruta del proceso en uso.

### Resultado acotado

El ensayo del 20 de diciembre a las 11:00 en Windows 11 x64 terminó a las 11:07 con salida 0. El frontend histórico y el JAR se compilaron desde 1d05334, antes del cambio exclusivo del selector en Playwright. PostgreSQL 17.10 usó la base nueva df_load_d860b6a672. Se cargaron 500 matrículas y 10.000 reservas sintéticas. El proceso limitó a cuatro CPU lógicas y 8 GiB el conjunto incluido el generador. Spring ejecutó con heap máximo de 384 MiB. En paralelo hubo actividad de Jenkins en WSL, fuera del grupo de procesos.

Tras 60 segundos de calentamiento, se midieron cinco minutos con 20 clientes. El cliente consultó un intervalo de siete días para transmisión automática y pidió la primera página. Cada diez ciclos intentó una reserva y canceló las altas con éxito. Los 31 conflictos esperados se contabilizaron aparte, incluidos los del calentamiento. Cero errores inesperados. Se cumplieron los dos límites de RNF03. [Salida real](limites.txt).

| Operación | Muestras | p50 ms | p95 ms | p99 ms | Umbral p95 ms |
|---|---:|---:|---:|---:|---:|
| Disponibilidad | 13.459 | 32,09 | 57,74 | 76,01 | < 500 |
| Alta confirmada | 1.333 | 28,35 | 68,43 | 99,97 | < 800 |

## Repetición de navegador con persistencia

En Windows, el 20 de diciembre de 2026 a las 11:08, `npm run e2e` sobre 87de2e7 finalizó con salida 0, 15 pruebas en 59,0 segundos. En cada uno de los seis proyectos se recargó la lista de horarios del alumno y se verificó la misma fecha y transmisión. En administración se eligió un vehículo, se recargó y se comprobó su identificador. La selección se identificó con el rol accesible combobox y el nombre exacto Vehículo. La prueba de docente también siguió pasando en los seis proyectos. El perfil histórico se detuvo después de la prueba.
