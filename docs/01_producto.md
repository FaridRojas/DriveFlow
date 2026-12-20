# Qué debe poder demostrar DriveFlow

La demostración empieza con dos alumnos que intentan reservar el mismo vehículo. Termina con una clase evaluada y el avance actualizado. Esa secuencia conecta la interfaz Angular con las garantías de PostgreSQL.

## Cómo usar este paquete

|Archivo|Para qué sirve|
|---|---|
|INICIO_DOT.md|Instrucción copiable, orden de lectura y límites de ejecución.|
|ESTADO.md|Registro reanudable de fases, pruebas, fallos y siguiente paso.|
|docs/01 a 03|Producto, pantallas, permisos, arquitectura y calidad.|
|docs/04 a 05|Relaciones, invariantes, contratos HTTP y transacciones.|
|docs/06 a 07|Pasos P00 a P11, Jenkins, pruebas y entrega.|
|docs/08 y baseline/|Versiones, fuentes, excepciones, manifiesto y bloqueo de npm.|
|db/|Migración inicial, pruebas reversibles y ensayo de concurrencia.|

## Alcance de la primera entrega

Una academia y una sede en Bogotá. Cuentas creadas por administración, un rol por cuenta, clases prácticas individuales y teoría grupal con enlace o aula gestionada por la academia fuera de la plataforma. Interfaz en español de Colombia, precios enteros en COP y datos ficticios. Solo se muestra el precio del curso.

La entrega incluye avisos internos, historial, reseñas privadas, bloqueos manuales de vehículos y docentes, pruebas y despliegue local con Jenkins. Los cursos y horas de ejemplo son parámetros de demostración sin valor de certificación.

## Lo que queda para una segunda versión

Pagos, WhatsApp, correo, lista de espera, optimización automática de horarios, varias sedes, expedientes de mantenimiento, documentos de vehículos y PWA. Conservar sus ideas en BACKLOG.md. Ninguna de ellas condiciona la primera entrega.

> Primer resultado útil. Al terminar P05, un estudiante ya puede reservar una práctica de extremo a extremo. Probarla antes de invertir tiempo en informes y detalles visuales.

# Cuentas, oferta y disponibilidad

Cada requisito termina en un comportamiento observable. Usar los identificadores RF en pruebas, registro de progreso y revisiones de código.

|ID|Requisito y actor|Criterio de aceptación|
|---|---|---|
|RF01|Acceso de los tres perfiles|El correo se normaliza. El inicio válido abre la página del rol. Un fallo devuelve un mensaje genérico. Al cerrar sesión, la API y el canal en vivo dejan de aceptar la sesión.|
|RF02|Administración de personas|El administrador crea, consulta, edita y desactiva usuarios. El duplicado de correo se rechaza. Impedir desactivar al último administrador o a alguien con clases pendientes sin resolverlas.|
|RF03|Cursos y matrículas|Configurar horas prácticas, teóricas y tarifa. Al matricular, conservar el valor pactado. Rechazar la segunda matrícula activa del mismo alumno en el mismo curso. Conservar historial al archivar.|
|RF04|Flota y disponibilidad|Administración registra placa, modelo, transmisión, kilometraje y estado. Se rechazan duplicados y kilometraje decreciente. Un vehículo inactivo queda fuera de las ofertas.|
|RF05|Jornadas del instructor|El instructor gestiona sus ventanas y el administrador gestiona todas. Desplegar repeticiones a fechas concretas. Rechazar solapes y recortes que dejen clases fuera del turno.|
|RF06|Bloqueos con motivo|El instructor bloquea sus franjas. Administración bloquea docentes o vehículos. Un cruce devuelve 409 y los conflictos visibles para el actor. Un bloqueo nunca cancela reservas por sí solo.|
|RF07|Clases teóricas|Administración publica una sesión para un curso y un instructor habilitado. Admitir de 2 a 50 plazas, sin vehículo. Impedir un segundo alumno en la misma plaza.|
|RF08|Búsqueda de horarios|El alumno filtra por matrícula, modalidad, día, docente y transmisión y elige una combinación. Excluir recursos inactivos, horas pasadas, cruces, cupos agotados y días sin jornada. Ofrecer otras franjas válidas.|

> Prueba de permisos. Un instructor que cambia el identificador de otra agenda debe recibir un rechazo del servidor aunque manipule la URL directamente.

# Reservas, asistencia y resultados

La reserva pertenece a una matrícula. La clase que ocupa un horario es una entidad distinta. Esa separación permite que una sesión teórica tenga varios asistentes.

|ID|Requisito y actor|Criterio de aceptación|
|---|---|---|
|RF09|Confirmar reserva|El alumno usa su propia matrícula. Administración puede actuar por él. Una práctica reserva instructor y vehículo juntos. Teoría ocupa una plaza. Un doble clic genera una sola reserva.|
|RF10|Cancelar o mover|El alumno y administración ven el efecto antes de confirmar. Si el destino falla, la reserva original sigue vigente. Un movimiento exitoso crea una sustituta enlazada y deja rastro.|
|RF11|Agenda e historial|El estudiante ve sus reservas y próximas clases. El docente ve sus grupos y prácticas. Administración filtra todas por recurso, estado y fecha. Después de recargar se conserva el filtro.|
|RF12|Registrar asistencia|Solo el docente asignado cierra la clase finalizada. Marca presente o ausente a cada inscrito. Rechazar cierres anticipados, parciales o repetidos. Registrar el grupo en una transacción.|
|RF13|Evaluar y consultar|Cada práctica asistida lleva observación y cinco notas de 1 a 5. Una ausencia carece de evaluación. Solo el alumno, el docente asignado y administración consultan el resultado.|
|RF14|Progreso individual|Mostrar horas objetivo, asistidas, reservadas y libres por modalidad. El alumno ve últimas notas y recomendaciones. Completar la matrícula al cumplir ambos objetivos.|
|RF15|Reseñas y avisos|Permitir una reseña privada de 1 a 5 por asistencia propia. Avisar de reserva, cambio, cancelación, evaluación y recordatorio. Al marcar un aviso como leído permanece así tras recargar.|
|RF16|Indicadores y auditoría|Administración filtra fechas para ver ocupación, ausentismo y clases dictadas. Puede rastrear quién hizo un cambio, qué cambió y cuándo, sin exponer credenciales.|

> Aceptación de extremo a extremo. Reservar como alumno, terminar la práctica como docente y verificar que aumenta el progreso sin alterar dos veces el saldo.

# Reglas de negocio y casos límite

Estos valores iniciales son decisiones de producto configurables para una academia ficticia. Validarlos en el servidor con un reloj inyectable y mostrarlos antes de confirmar la reserva.

## Agenda y saldo

|Regla|Comportamiento esperado|
|---|---|
|R01 · Tiempo|Zona America/Bogota. Mostrar hora local y enviar ISO 8601 con offset. Clases de 60 minutos que comienzan en punto. Usar intervalos [inicio, fin). Las 08:00 a 09:00 y 09:00 a 10:00 son compatibles.|
|R02 · Ventana|Ofrecer inicios desde ahora + 2 horas hasta ahora + 30 días, inclusive. La clase completa cabe en una jornada. Abrir teorías solo dentro de la disponibilidad del docente.|
|R03 · Cambio|El alumno mueve o cancela hasta 12 horas antes, inclusive. Administración puede exceptuar los plazos antes del inicio con motivo. Nunca exceptuar solapes, capacidad o saldo.|
|R04 · Consumo|Saldo = objetivo menos asistidas menos reservadas. Ausencias y cancelaciones liberan la hora. La asistencia convierte una reserva en avance. Nunca usar el saldo mostrado por Angular como autoridad.|
|R05 · Invariantes|Al mover, conservar modalidad, curso, matrícula y titular. El cambio no consume una hora extra. Una teoría vacía sigue publicada hasta que la retire administración o se cierre.|
|R06 · Catálogo|Congelar objetivos de un curso tras la primera matrícula. Versionar con otro código si cambian. Archivar impide nuevas matrículas y respeta las vigentes. Retirar una matrícula exige resolver sus reservas.|

## Ejemplo de conciliación

Si un alumno tiene 10 horas prácticas, 4 asistidas y 2 reservadas, conserva 4 libres y un 40 % de progreso. Al asistir a una quinta hora tendrá 5 asistidas, 1 reservada y 4 libres. Al cancelar la que queda tendrá 5 libres.

## Indicadores sin doble conteo

Progreso = asistidas / objetivo. Para objetivo cero mostrar «No aplica» y considerar ese requisito cumplido. Ocupación por instructor = minutos de clase planificada o finalizada / minutos de jornada sin bloqueos. Recortar ambos al período y contar cada grupo una vez. Ausentismo = ausencias / (ausencias + asistencias). Sin denominador mostrar «Sin datos».
