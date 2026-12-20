# Interfaz de DriveFlow

[Ver la aplicación](../README.md) · [Probar la versión de entrega](../README.md#pruebas-desde-un-clon-limpio)

Angular y TypeScript implementan tres portales. Las [rutas](src/app/app.routes.ts) cargan cada vista según el perfil. El [cliente HTTP](src/app/api.ts) gestiona la sesión y la paginación. La API de Spring Boot valida el acceso a cada recurso.

## Seguir una reserva en el código

1. [Disponibilidad](src/app/availability-filters.ts) reúne fecha, modalidad, instructor y transmisión en un formulario reactivo.
2. [Selección de horario](src/app/booking.ts) distingue una práctica con vehículo de una sesión de teoría con plazas. El mismo módulo prepara las cabeceras para reintentos y cambios de versión.
3. [Agenda](src/app/desk.ts) solicita la reserva, procesa el resultado y actualiza la información visible ante los avisos del servidor.
4. [Asistencia](src/app/attendance.ts) registra la clase y valida las calificaciones de la práctica.

## Pruebas de referencia

- [Vitest sobre los campos numéricos](src/app/catalog.spec.ts) comprueba el tipo enviado por los controles reales de Angular, incluidos los kilómetros con valor cero.
- [Playwright con dos sesiones](e2e/contention.spec.ts) comprueba el resultado de dos intentos de reserva del mismo horario.
- [Compatibilidad y accesibilidad](../docs/evidencias/P09/accesibilidad.md) recoge los resultados en Chromium y Firefox para tres anchos de pantalla.

Ejecuta las pruebas en la copia de compilación **`build/candidate/frontend`** que se genera desde la raíz del repositorio. El directorio fuente conserva las versiones históricas para comparar las correcciones. Los recorridos de navegador que crean reservas requieren una instalación de prueba desechable.
