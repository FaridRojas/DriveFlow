# Catálogos y oferta

20 de diciembre de 2026. `node infra/test-catalog.mjs` terminó con salida 0 sobre Windows y también en ServiceIT antes de la ampliación de saldo cero. Se normalizó una placa, se rechazaron duplicados y kilometraje decreciente. Tras aumentar la tarifa de 100 a 250 la matrícula conservó el valor de 100. No se pudo reducir la jornada con una sesión publicada. Se comprobaron límites de capacidad, bloqueos, filtros, rol y paginación. RuleTests usa reloj fijo para los extremos de 2 h, 30 días y 12 h. Véanse también [integridad SQL](../P02/migracion.md) y [plan de consulta](../P09/carga.md).

El ensayo adicional `node infra/test-boundaries.mjs` (0) midió la oferta real del segundo docente para el automático entre 08 y 12. Antes del bloqueo había cuatro opciones. Al bloquear 09:30–10:30 solo quedaron 08 y 11. Después de retirarlo volvieron las cuatro.

## Ampliación del 20 de diciembre de 2026

[Corrección del formulario de flota y asignación de vehículo](formulario-flota.md) integrada en 47eb913. Se conservan las pruebas previas y los bloqueos históricos.

A las 13:01, Gradle candidato con Testcontainers terminó en 58 s con salida 0. [test-calendar.mjs](../../../infra/test-calendar.mjs) crea un instructor sin jornada en PostgreSQL desechable. No recibe franjas hasta habilitarlas. Se rechazan cero y 53 semanas, duración cero y consultas superiores a siete días. Un cruce en la tercera semana revierte las dos primeras. Al retirarlo, las 52 semanas coinciden por fecha, hora, UUID y solicitud con los 52 registros de creación. Se admite un segundo turno contiguo a las 10 y se rechaza su recorte a las 09:59.

Un bloqueo del instructor de 09:30 a 10:30 deja 08 y 11. Un bloqueo del automático mantiene las cuatro horas con los manuales. La inactivación del vehículo o del docente retira las ofertas. Un bloqueo sobre práctica y teoría muestra ambos intervalos en Bogotá al actor autorizado. La reserva sigue activa hasta su cancelación expresa. La baja del docente continúa rechazada mientras quede la teoría sin resolver. Las sondas de ServiceIT verificaron 82 transacciones, 216 mutaciones y 133 entradas, cero discrepancias, más el recordatorio independiente.

## Recorridos de navegador aprobados en Jenkins #10

En la imagen 0dd5bc6, [check-windows.mjs](../../../frontend/check-windows.mjs) dio de alta un instructor ficticio en la base temporal, abrió su agenda y envió dos series de dos semanas. Cada día se mostraron 08–10 y 10–12. El intento 09:59–11:00 devolvió 409 con el tipo, las fechas y las horas de ambos cruces. Tras recargar siguieron las cuatro tarjetas, cada una con su responsable. [Captura de escritorio](../P09/jornadas.png) y [registro](../P09/windows.txt).

También se intentó bloquear una teoría ocupada desde administración en los seis proyectos de [accesibilidad](../P09/accesibilidad.md). El aviso anunció la teoría de 10 a 11 en Bogotá y el formulario conservó el motivo. [Captura móvil](../P09/cruce.png). El formato de los controles de fecha nativos depende del navegador. Las tarjetas y los mensajes de conflicto usan hora de Bogotá.
