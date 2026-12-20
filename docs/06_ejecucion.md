# P00 a P02  /  Preparar el proyecto

Completar los pasos en orden. Marcar un paso solo después de ejecutar su comprobación. P00 a P02 dejan un proyecto reproducible y una base que se puede recrear sin datos personales.

## P00 · Inventario y aislamiento

1. Leer INICIO_DOT.md, ESTADO.md y los documentos. Trabajar en un directorio exclusivo. Comprobar si hay un Git de un proyecto distinto en una carpeta superior. No modificarlo ni incorporar archivos ajenos.
2. Registrar sistema, CPU, memoria y salidas de git --version, java -version, node -v, npm -v, docker version y docker compose version. Comparar con docs/08_versiones.md.
3. Preparar herramientas locales al proyecto. No degradar el sistema anfitrión. Inventariar cada componente, fijar las excepciones y resolver primero el acceso a PostgreSQL con btree_gist.

> Salida P00. Inventario con versiones, excepciones justificadas, rutas y procesos bloqueados. Actualizar el registro aunque Docker no esté disponible.

## P01 · Esqueleto ejecutable

1. Crear backend/, infra/ y docs/evidencias/. Reservar frontend/ para la CLI. Crear .gitignore, .env.example y README.
2. Usar la CLI local de baseline/frontend para generar una aplicación standalone, estricta, con rutas, SCSS y sin SSR. Usar --skip-install y --skip-git. Copiar el manifiesto y el lock antes de npm ci. Crear frontend/e2e/.
3. Crear Gradle Wrapper verificado, Java 21 y Spring Boot. Configurar web MVC, validación, datos JPA, seguridad, WebSocket, migraciones y salud. Perfil local con proxy de desarrollo y PostgreSQL en Compose.

> Salida P01. Compilar ambos proyectos. Ver una pantalla Angular que consulte la salud real del backend y maneje una caída. Versionar el primer Jenkinsfile con build y pruebas.

## P02 · Persistencia y semillas

1. Copiar V1 al directorio de migraciones de Flyway. Separar db/comprobar.sql de las migraciones. Ejecutar en PostgreSQL limpio, validar y repetir el arranque sin cambios de esquema.
2. Crear semillas exclusivas de demo con reloj configurable, tres perfiles y datos de agenda. Automatizar BD01 a BD11 en pruebas de integración.

> Salida P02. Una instalación limpia pasa las comprobaciones de db/VALIDACION.md. Guardar informe, esquema aplicado y comando repetible.

# P03 a P05  /  Primera reserva

El objetivo de esta etapa es demostrar el flujo crítico con una API y una base reales. Mantener las pantallas sencillas hasta asegurar la integridad de las reservas.

## P03 · Acceso y permisos  /  RF01 y RF02

1. Implementar la creación administrativa, hash de credenciales, rotación y revocación de sesión. Añadir autorización por rol y titularidad antes de exponer consultas.
2. Crear acceso, navegación por perfil, manejo de renovación y salida. Simular varias solicitudes simultáneas al expirar el token.
3. Probar credenciales inválidas, cuenta deshabilitada, intentos de leer otro perfil, cierre en dos pestañas y conservación del último administrador.

> Salida P03. Las tres cuentas aterrizan en rutas distintas. Una llamada directa a la API con un rol incorrecto se rechaza y no cambia datos.

## P04 · Cursos, flota y agenda  /  RF03 a RF08

1. Construir catálogos, matrículas y ventanas. Añadir bloqueos y sesiones de teoría. Implementar validaciones de período, docente y vehículo con errores por campo.
2. Calcular franjas de práctica restando conflictos de jornadas y cruzando recursos compatibles. Para teoría consultar sesiones publicadas y plazas libres. Incluir cruces del alumno y saldo.
3. Implementar filtros reactivos, vista diaria y semanal, controles accesibles y estados vacíos. Medir la consulta y revisar N+1 con un conjunto amplio.

> Salida P04. Un bloqueo parcial elimina solo las horas que toca. Los intervalos contiguos y los demás vehículos siguen disponibles. Un profesor sin jornada no aparece en la oferta.

## P05 · Reserva de práctica  /  RF09 y RF11

1. Implementar POST /bookings para práctica, con idempotencia, bloqueos, validación, evento, plaza, aviso y auditoría dentro de la misma transacción.
2. Conectar el asistente Angular y el detalle real de la reserva. Probar doble clic, reconexión, una matrícula sin saldo y dos estudiantes con el mismo vehículo.
3. Ejecutar una carrera con barrera de inicio y verificar los registros que quedaron en PostgreSQL. Guardar capturas de ambas respuestas sin tokens.

> Salida P05. El ganador ve su próxima clase. El segundo alumno recibe un conflicto y alternativas. No queda evento huérfano. Grabar la primera demostración local.

# P06 a P08  /  Completar el servicio

Antes de añadir más vistas, volver a ejecutar la prueba de la primera reserva. Cada ampliación debe mantener las garantías de concurrencia verificadas en P05.

## P06 · Teoría y cambios  /  RF07, RF09 a RF11

1. Confirmar plaza de teoría en una sesión ya programada. Mostrar cupos restantes sin publicar la lista de alumnos. Probar la carrera por la última plaza.
2. Implementar cancelación y cambio atómico. Al buscar destino de una reprogramación, aceptar replacingBookingId validado para descontar solo la ocupación sustituida y devolver su hora al saldo simulado.
3. Añadir diálogo de motivo, filtros persistentes, botón «Mover» y arrastre con reversión. Probar límites exactos de 12 h, caso de 11 h 59 min y administración con excepción motivada.

> Salida P06. Una matrícula con saldo libre cero puede mover una reserva vigente. Un destino ocupado deja intacto el original. Cancelar un asiento no borra el grupo.

## P07 · Asistencia y avance  /  RF12 a RF15

1. Implementar listado autorizado, cierre por lote, notas por competencia y consulta de progreso. Para una teoría sin anotados permitir cierre vacío una vez terminada.
2. Construir el formulario de asistencia y panel individual. Añadir reseña solo tras asistencia. Mostrar por separado próximas clases y clases ya vencidas pendientes de cierre.
3. Conciliar con la vista de horas. Probar ausencia, doble cierre, curso sin teoría, retiro con pendientes y alumno que alcanza ambos objetivos.

> Salida P07. Cerrar una práctica incrementa el avance una vez. La ausencia libera una hora. Ninguna cuenta ajena puede consultar la evaluación.

## P08 · Avisos y actualización en vivo  /  RF11 y RF15

1. Publicar invalidaciones después de confirmar. Separar avisos personales de cambios de disponibilidad. Añadir reconexión gradual y consulta HTTP de respaldo.
2. Programar recordatorio interno único para reservas aún vigentes que empiecen en los próximos 60 min. Al reiniciar, consultar de nuevo y deduplicar en BD.
3. Abrir dos sesiones aisladas. Cortar el canal, reservar en la otra, restablecer y medir la sincronización. Cerrar una sesión y verificar que deja de recibir mensajes.

> Salida P08. Capturar evidencia de la actualización y de la consulta de respaldo. Dos ejecuciones del recordatorio generan un aviso por destinatario y reserva.

# P09 a P11  /  Verificar y entregar

Las últimas fases convierten el flujo funcional en una demostración que otra persona puede instalar y revisar. No sustituir un resultado faltante por una captura de un resultado esperado.

## P09 · Administración y calidad  /  RF16

1. Construir indicadores con las fórmulas de R01 a R06 y auditoría paginada. Comparar manualmente un día de prueba con el resultado SQL. Verificar que una clase grupal se cuenta una vez.
2. Probar enlaces profundos, navegación por teclado, textos largos, errores de validación y seis combinaciones de navegador y ancho.
3. Añadir pruebas de carga con cliente HTTP de Java o Node ya fijado. Separar conflictos deliberados de errores inesperados. Guardar percentiles, semilla, consultas relevantes y recursos usados.

> Salida P09. Adjuntar matriz RF y RNF, capturas de los tres perfiles y evidencia de rendimiento. Identificar de forma explícita cada desviación.

## P10 · Automatización y recuperación

1. Construir un artefacto con Angular embebido en el JAR y una imagen identificada por el SHA de Git. Configurar redes privadas, healthcheck, secretos locales fuera del repositorio y usuario de ejecución sin privilegios.
2. Completar Jenkins, verificar controles con una rama de prueba temporal y publicar informes locales. Un fallo de prueba debe impedir que cambie la versión en ejecución.
3. Ensayar restauración a otra base a partir de pg_dump y comparar usuarios, reservas, saldos y migraciones. Volver a la imagen previa solo si el esquema es compatible.

> Salida P10. Evidencia de una ejecución fallida controlada y otra exitosa. Si falta Jenkins, conservar como pendiente la validación real aunque los comandos locales pasen.

## P11 · Entrega para revisión

1. Ensayar instalación desde un directorio limpio. Documentar requisitos mínimos, variables, comandos y cuentas de demo sin contraseñas públicas.
2. Actualizar OpenAPI, modelo, decisiones, versiones efectivas y guion de entrevista. Enlazar pruebas con requisitos. Revisar el diff y el material de IA en busca de información sensible.
3. Preparar resumen de entregables, fallos, riesgos abiertos, trabajo pendiente y comandos para reanudar. Mantener el entorno de demostración local.

> Salida P11. Entrega reproducible con resultados reales. La revisión humana y cualquier publicación externa se registran por separado.
