# Alta de vehículos y asignación de prácticas

Pruebas del 20 de diciembre de 2026. La incidencia de kilometraje se reprodujo después de la aprobación del recorrido manual comunicada por el usuario. Esta prueba técnica se hizo en un proyecto Compose temporal, con PostgreSQL 17.12 y datos ficticios propios. Se conservó el volumen de la demo aprobada.

## Cómo asignar una clase

1. En **Catálogos → Flota**, registra un vehículo activo. Escribe el kilometraje en kilómetros enteros, por ejemplo `12500` o `0` para un vehículo nuevo.
2. En **Catálogos → Jornadas**, indica el instructor, inicio y fin del turno. El campo Semanas permite repetir el turno. Si se omite, se crea una sola jornada.
3. En **Reservar**, elige la matrícula del alumno, la modalidad Práctica, la fecha y, si lo deseas, la transmisión y el instructor. El alumno también puede hacer esta selección desde su portal.
4. Escoge la tarjeta con la hora, el instructor y el modelo deseados. Pulsa **Elegir horario → Confirmar reserva**. Comprueba el resultado en **Agenda**. Administración puede filtrar por placa.

La vista `practice_slot` ofrece combinaciones de una hora con instructor habilitado y vehículo activo, descontando ocupaciones y bloqueos. Al confirmar, el servidor valida la combinación de nuevo y guarda un evento con ambos recursos y la reserva del alumno. No existe una vinculación permanente de un vehículo a un docente. Para teoría, administración publica una clase desde **Catálogos → Sesiones teóricas** con curso, instructor, inicio y plazas. Esa clase no utiliza vehículo.

## Reproducción y corrección

En la versión `87de2e7`, el formulario dinámico configuraba el tipo del campo después de elegir el adaptador de Angular. El servidor recibió `"odometerKm":"12500"` y devolvió HTTP 422. Un curso nuevo también devolvió 422 por `practiceHours`. La prueba se hizo escribiendo en los controles del navegador.

La plantilla usa ahora un campo estático de tipo numérico para los enteros y comprueba sus límites antes del envío. Se conserva la validación estricta del servidor. La prueba de regresión de [catálogos](../../../frontend/src/app/catalog.spec.ts) usa eventos del formulario y examina los tipos enviados al servicio. Las diez pruebas iniciales fallaron sobre el formulario anterior. Con la corrección y una prueba adicional de jornadas sin repetición pasaron las 11 pruebas del catálogo y las 41 pruebas de Angular de esta copia.

## Resultados en Chromium

Playwright sirvió los archivos estáticos de la compilación de producción de Angular 22.2.1 sobre el servidor temporal de la versión `87de2e7`. Las peticiones de negocio se procesaron en Spring Boot y PostgreSQL. El ensayo final de Jenkins se registra por separado.

| Operación | Resultado observado |
|---|---|
| Enviar campo vacío, −1, 3.25 y 2147483648 | Mensaje del campo y cero solicitudes de alta |
| Crear QA0001 con 12500 km y QA0002 con 0 km | Ambos HTTP 200 con kilometraje numérico |
| Cambiar QA0001 a 12540 e intentar bajarlo a 12499 | HTTP 200 y 422 respectivamente. La lectura persistida fue 12540 |
| Crear curso QA11 con 1 h de práctica, 0 de teoría y 125000 COP | HTTP 200. Las tres cantidades coincidieron en PostgreSQL |
| Usar el acceso a Reservar desde Jornadas y elegir QA0001 para alumno 8 con docente 2, 26/12/2026 a las 08:00 de Bogotá | HTTP 201. Una práctica reservada, visible en ambas agendas y comprobada en PostgreSQL |
