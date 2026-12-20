# Qué verá cada persona

El calendario es el centro del producto. En móvil se abre una lista diaria de horas disponibles. En escritorio se muestra la semana y un panel lateral con la clase seleccionada. Los datos y permisos son los mismos en ambas vistas.

|Ruta Angular|Acción principal|Estados que debe resolver|
|---|---|---|
|/acceso|Iniciar sesión y volver a la ruta autorizada|Envío en curso, error genérico, sesión caducada y cuenta sin permisos.|
|/alumno/inicio|Ver próximo turno, horas por completar y evaluación reciente|Sin matrícula, sin reservas, pendiente de asistencia o curso completo.|
|/alumno/reservar|Elegir matrícula y modalidad, buscar, revisar y confirmar|Sin cupos, saldo agotado, conflicto y reintento conservando filtros.|
|/alumno/agenda|Consultar detalle, mover, cancelar o reseñar|Explicar el límite de cambio y mostrar la fecha exacta.|
|/instructor/agenda|Editar disponibilidad y abrir la lista del grupo|Día libre, choque con bloqueo o práctica aún sin terminar.|
|/instructor/clases/:id|Marcar asistencia, puntuar y cerrar clase|Borrador local, campos faltantes y cierre simultáneo.|
|/admin/agenda|Filtrar por docente y gestionar clases y bloqueos|Conflictos con enlaces a reservas y acción de reasignar una práctica.|
|/admin/catalogos|Gestionar personas, cursos, matrículas y flota|Paginación, alta, edición, duplicados y baja con pendientes.|
|/admin/indicadores|Explorar actividad, ausencias y auditoría|Rango sin datos y denominadores en cero.|
|/avisos|Leer novedades propias y saltar al detalle|Lista vacía, reconexión y contador de pendientes.|

## Decisiones visuales

Usar una base clara, tipografía del sistema y textos cortos. Combinar color con etiqueta e icono. Cada tarjeta indica día, franja, modalidad, instructor y, si corresponde, transmisión. La confirmación muestra el saldo posterior y hasta cuándo podrá cambiarse.

> Ensayo en móvil. Con 360 px de ancho se debe poder buscar, reservar, mover y cancelar sin desplazamiento horizontal. La agenda semanal siempre ofrece «Ver como lista».

# Cómo construir el frontend

Organizar por funciones. Cada ruta carga componentes standalone y su propio servicio de estado. El servidor decide disponibilidad, permisos y saldo. Angular conserva filtros y borradores de la operación actual.

## Componentes y responsabilidades

|Pieza|Comportamiento verificable|
|---|---|
|core/auth y core/http|Estado de sesión en memoria, guardas por rol e interceptor para la API propia. Al recibir varios 401 renovar una sola vez y limitar cada petición a un reintento.|
|shared/ui|DateRange, StatusLabel, ErrorSummary, ConfirmDialog y ProgressMeter. Entradas tipadas, eventos y pruebas de teclado. Sin llamadas HTTP en los componentes de presentación.|
|BookingWizard|Reactive Forms tipados con pasos de curso, horario y resumen. Cambiar de modalidad limpia recursos incompatibles. Desactivar envío en curso y recuperar el foco al resolver.|
|AvailabilityFacade|Signals para filtros y resultado. Computed para resumen y saldo previsto. RxJS con distinctUntilChanged y switchMap descarta consultas obsoletas. Limpiar suscripciones al destruir la vista.|
|AgendaView|FullCalendar estándar para semana y día. Usar tabla propia con CDK para columnas por instructor. Sin recursos prémium. La acción «Mover» funciona con teclado y valida igual que el arrastre.|
|AttendanceForm|FormArray para el grupo. Exigir todas las marcas. Para práctica asistida, incluir cinco controles y comentario. Deshabilitar datos inaplicables al elegir ausencia.|
|ProgressPanel|Mostrar progreso por modalidad, últimas habilidades y tabla equivalente accesible. No redondear el saldo ni calcular la finalización a partir de porcentajes.|

## Comportamiento ante un conflicto

1. El cliente conserva la selección anterior hasta recibir confirmación. En un arrastre guardar la posición original.
2. Ante 409, revertir la vista, anunciar el motivo y actualizar los horarios. Mostrar hasta tres alternativas del mismo curso y tipo.
3. Ante una desconexión, ofrecer reintento con la misma clave. Si se cambian los datos, crear una clave nueva. Tras reconectar al canal en vivo consultar otra vez la agenda.

> Prueba Angular. Simular dos respuestas en orden inverso. Debe quedar visible únicamente la lista del filtro más reciente.
