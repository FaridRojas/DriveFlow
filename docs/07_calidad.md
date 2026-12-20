# Pipeline de Jenkins y recuperación

Usar un Jenkinsfile declarativo y un agente desechable en una red privada. Identificar el artefacto por commit y conservar un conjunto de informes por ejecución. La promoción automática termina en un entorno de demostración local.

|Etapa|Acción|Condición para continuar|
|---|---|---|
|01 · Preparar|checkout scm, verificar herramientas, locks, firmas o hashes y espacio. Activar timeout y evitar despliegues simultáneos.|Bloquear versiones no inventariadas o referencias flotantes.|
|02 · Angular|npm ci, pruebas Vitest con cobertura, compilación de producción y control de presupuesto del bundle.|Cero fallos. Conservar JUnit y LCOV. Los avisos de tamaño se revisan.|
|03 · Java y BD|Gradle Wrapper clean check, integración Testcontainers en PostgreSQL 17.10 y JaCoCo XML.|Migraciones limpias, SQL y carreras aprobadas. Sin sustituir PostgreSQL por H2.|
|04 · Calidad|SonarScanner con código, binarios e informes de cobertura. Esperar el resultado de la puerta de calidad.|Exigir umbrales de RNF08 y revisión de hallazgos relevantes. Un timeout falla la etapa.|
|05 · Empaquetar|Copiar dist a recursos estáticos antes de bootJar. Crear imagen con etiqueta de commit y guardar su digest.|Comprobar que API, rutas profundas de Angular y recursos estáticos funcionan.|
|06 · Seguridad|Trivy sobre repositorio e imagen. Actualizar la base de avisos y guardar el inventario de componentes.|Detener ante secretos, hallazgos aplicables de riesgo alto o crítico o escáner sin datos válidos.|
|07 · Ensayo|Levantar Compose temporal con nombre único. Esperar salud, crear semillas, ejecutar Playwright y guardar trazas saneadas.|Cero errores críticos en los tres perfiles. Limpiar solo recursos del ensayo.|
|08 · Despliegue|En rama de integración validada, respaldar BD, promover el mismo digest a demo local y verificar salud, acceso y consulta.|Si falla, conservar evidencia y restaurar la imagen compatible previa. Recuperar datos solo sobre copia separada.|

## Entorno de trabajo

Usar credenciales de Jenkins con alcance mínimo y agentes aislados. No montar el socket Docker en el controlador. Mantener fuera de Git secretos y tokens. El bloque post archiva informes también si una etapa falla. Documentar por separado qué pudo ejecutarse sin Jenkins.

# Pruebas que deciden la entrega

Preparar un conjunto determinista. Usar reloj fijo para pruebas y fechas relativas a hoy para demo. Los nombres, correos y matrículas de prueba deben ser sintéticos.

## Conjunto mínimo

Un administrador, tres docentes, veinte alumnos con matrícula activa, un alumno sin matrícula, dos cursos, un vehículo automático y dos manuales. Publicar una teoría con una plaza restante, una práctica ya acabada por cerrar, dos jornadas contiguas y un bloqueo parcial. Añadir matrícula agotada y matrícula completada.

|Caso|Acción y resultado exigido|Cobertura|
|---|---|---|
|T01|Reutilizar sesión revocada y pedir una evaluación ajena. Rechazo sin filtraciones, también en el canal en vivo.|RF01, RF02, RF13|
|T02|Duplicar matrícula y placa con espacios y mayúsculas. Rechazar sin crear registros parciales.|RF03, RF04|
|T03|Reducir una jornada con reservas y bloquear un recurso ocupado. Devolver conflicto y conservar el calendario.|RF05, RF06, RF08|
|T04|Veinte solicitudes distintas por el único automático y luego por una plaza de teoría. En cada lote, una alta y 19 conflictos.|RF07, RF09|
|T05|Repetir el mismo POST tras perder la respuesta. Misma clave y cuerpo devuelven la reserva original. Con otro contenido, 409.|RF09, RF16|
|T06|Mover una reserva con cero horas libres. Forzar fallo después de cancelar. Se conservan la original, su cupo y el saldo.|RF10, RF11|
|T07|Cerrar una clase dos veces y otra con lista incompleta. Solo el primer cierre válido afecta avance y evaluación.|RF12 a RF14|
|T08|Aislar dos contextos Playwright. Reservar, desconectar y volver a conectar. Ver una actualización y una reseña por asistencia.|RF11, RF15|
|T09|Una teoría con 10 asistentes ocupa una hora de instructor. Verificar indicadores, aviso único y auditoría por solicitud.|RF15, RF16|
|T10|Clonar en limpio, probar la carga y recuperar la copia. Vincular tiempos, resultados y pantallazos saneados al SHA.|RNF01 a RNF10|

> Capas de prueba. Vitest cubre estado, formularios y componentes. JUnit y Mockito cubren reglas con reloj fijo. Testcontainers prueba SQL real. Playwright comprueba recorridos completos.

# Trabajo autónomo y revisión humana

Dot puede ejecutar el plan por fases sin pedir decisiones rutinarias. El registro debe permitir que otra persona reproduzca las pruebas y distinga las propuestas de IA de lo que se verificó.

## Al comenzar y al terminar cada fase

1. Leer ESTADO.md y el diff actual. Confirmar el objetivo, sus requisitos y las dependencias pendientes. Conservar cambios preexistentes del usuario.
2. Escribir primero el caso de aceptación más arriesgado. Cuando sea viable ejecutarlo antes del cambio, registrar el fallo esperado. Hacer una modificación acotada y volver a probar.
3. Revisar el diff, la seguridad y los resultados. Guardar en docs/evidencias/Pxx/ el comando, salida resumida, código de retorno, entorno y pruebas pendientes. No incluir tokens, datos personales ni conversaciones privadas.
4. Actualizar ESTADO.md con fecha real, archivos modificados, pruebas ejecutadas y siguiente acción concreta. Hacer un commit acotado solo dentro del repositorio de DriveFlow cuando proceda. No publicar ni modificar el historial anterior.

## Si aparece un bloqueo

Corregir la causa y reintentar. Cuando falte un servicio externo, continuar ramas de trabajo que no dependan de él. Por ejemplo, sin Docker se pueden validar componentes y contratos, y ejecutar PostgreSQL aislado si está disponible. Testcontainers, Compose y Jenkins quedan pendientes hasta comprobarlos en su entorno.

## Evidencia de criterio técnico

|Registro|Contenido mínimo|
|---|---|
|docs/ia/uso.md|Objetivo, herramienta y versión reales, contexto entregado, archivos afectados y límites de la tarea.|
|docs/ia/validacion.md|Propuesta, prueba que la acepta o refuta, defecto observado, corrección y enlace al resultado. Sin inventar errores ni aprobaciones.|
|docs/decisiones/|Razón de cada decisión, alternativas, consecuencias y prueba. Priorizar exclusiones de horarios, seguridad y gestión de estado.|

## Guion de demostración de tres minutos

En 45 segundos mostrar el filtro de transmisión y la última franja disponible. En el minuto siguiente probar las dos sesiones y una reprogramación fallida. Durante 45 segundos cerrar una clase preparada y consultar el progreso. Dedicar los últimos 30 segundos a Jenkins y a una decisión de IA realmente verificada.
