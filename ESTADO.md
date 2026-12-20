# DriveFlow · Registro de ejecución

DriveFlow se ejecuta en [la demo local](https://127.0.0.1:18446/acceso). Consulta [cuentas e inicio](README.md) y [los ensayos de entrega](docs/evidencias/P10/entrega.md).

**Entrega local** — [Jenkins #10](http://127.0.0.1:18081/job/DriveFlow/10/) aprobó y desplegó 0dd5bc6 con la corrección de vehículos de 47eb913. La huella de 226 filas de la demo se conservó. [Evidencia y huellas](docs/evidencias/P10/entrega.md) · [Guion y comprobación final](docs/evidencias/P11/entrega.md) · [Resultados de carga](docs/evidencias/P09/carga.md).

**Siguiente acción** — Para abrir la versión aprobada, consulta [inicio y credenciales locales](README.md). Queda como revisión especializada el uso con tecnologías de asistencia.

Valores de estado permitidos: pendiente, en curso, parcial, bloqueada, verificada. No marcar como verificada una fase con controles obligatorios pendientes.

| Fase | Objetivo | Estado | Evidencia, bloqueo o siguiente paso |
|---|---|---|---|
| P00 | Herramientas, aislamiento y compatibilidad | verificada | [Inventario](docs/evidencias/P00/inventario.md) y [WSL](docs/evidencias/entorno-ci/README.md). Git Windows anfitrión y Git 2.55 en Linux. |
| P01 | Estructura, compilación y salud | verificada | [Compilación, certificación local y salud](docs/evidencias/P01/pruebas.md). |
| P02 | Flyway, Testcontainers y datos demo | verificada | [Flyway y BD01–BD11](docs/evidencias/P02/migracion.md), PostgreSQL 17.10 en Testcontainers. |
| P03 | Cuentas y permisos | verificada | [Acceso y permisos](docs/evidencias/P03/pruebas.md). 47 operaciones protegidas por seis identidades en Testcontainers. |
| P04 | Catálogos, jornadas y disponibilidad | verificada | [Catálogos y disponibilidad](docs/evidencias/P04/pruebas.md). 52 semanas, reversión y franjas contiguas. [Cruces en interfaz](docs/evidencias/P09/accesibilidad.md). |
| P05 | Primera reserva práctica en Angular | verificada | [Reserva real, vídeo, 201/409 y reintento](docs/evidencias/P05/carrera.md). |
| P06 | Teoría, cambio atómico y cancelación | verificada | [Última plaza, cambio con saldo cero y reversión](docs/evidencias/P06/pruebas.md). |
| P07 | Asistencia, evaluación y progreso | verificada | [Asistencia y avance](docs/evidencias/P07/pruebas.md). Verificado el paso a COMPLETED al alcanzar los dos objetivos. |
| P08 | Notificaciones y WebSocket | verificada | [Canal, desconexión, respaldo y aviso único](docs/evidencias/P08/canal.md). |
| P09 | Indicadores, accesibilidad y carga | verificada | [Mediciones y capturas](docs/evidencias/P09/carga.md). [54 estados, contraste y límites de la revisión técnica](docs/evidencias/P09/accesibilidad.md). |
| P10 | Jenkins, seguridad y recuperación | verificada | [Jenkins, escaneos y recuperación](docs/evidencias/P10/entrega.md). Entrega #10 y [conciliación de 83 transacciones](docs/evidencias/P10/conciliacion.md). [Prueba JUnit aislada](docs/evidencias/P10/negativo.md) verificada. |
| P11 | Instalación limpia y entrega | verificada | [Instalación, demo y guion](docs/evidencias/P11/entrega.md). [Guía aprobada por el usuario](docs/evidencias/P11/reporte-usuario.md). |

## Bitácora

Añadir una entrada por sesión o intento sustancial con fecha real, fase, requisito, archivos, prueba, código de salida, resultado, riesgo y próxima acción. Enlazar el commit únicamente si existe.

| Fecha real | Fase / RF | Prueba o modificación | Resultado | Enlace | Próximo paso |
|---|---|---|---|---|---|
| 2026-12-20T02:50:52.0893711-05:00 | P00 | Paquete, Git independiente, Node, npm y PostgreSQL | Verificados 18 archivos e inventario inicial | [Registro](docs/evidencias/P00/inventario.md) | Aislar JDK, Gradle y arrancar P01 |

## Matriz de aceptación

Resultados del agente con PostgreSQL 17.10 en Windows y Testcontainers y 17.12 en la demo de WSL. Cada enlace precisa el entorno de la prueba. La [aprobación manual de la guía](docs/evidencias/P11/reporte-usuario.md) se registra aparte.

| ID | Prueba | Entorno y versión | Resultado | Evidencia |
|---|---|---|---|---|
| RF01 | Tres roles, renovación concurrente, cierre y segunda pestaña | Windows y WSL · PostgreSQL 17 | verificada | [P03](docs/evidencias/P03/pruebas.md) |
| RF02 | Altas, desactivación, último administrador y acceso denegado. Bajas con clase rechazadas | Windows y WSL · PostgreSQL 17 | verificada | [P03](docs/evidencias/P03/pruebas.md) |
| RF03 | Matrícula duplicada, tarifa conservada y objetivos congelados | Windows y WSL · PostgreSQL 17 | verificada | [P04](docs/evidencias/P04/pruebas.md) |
| RF04 | Placa normalizada, kilometraje y baja | Windows y WSL · PostgreSQL 17 | verificada | [P04](docs/evidencias/P04/pruebas.md) |
| RF05 | Jornada, recorte y rol ajeno. Serie de 52 y reversión | Windows y WSL · PostgreSQL 17 | verificada | [P04](docs/evidencias/P04/pruebas.md) |
| RF06 | Bloqueo parcial y avisos con intervalos y tipo de conflicto | Windows y WSL · PostgreSQL 17 | verificada | [P04](docs/evidencias/P04/pruebas.md) |
| RF07 | Plaza final 201/409, alta y capacidad entre 2 y 50 | Windows y WSL · PostgreSQL 17 | verificada | [P06](docs/evidencias/P06/pruebas.md) |
| RF08 | Día, semana, límite de siete días, transmisión y recursos inactivos | Windows y WSL · PostgreSQL 17 | verificada | [P04](docs/evidencias/P04/pruebas.md) |
| RF09 | Dos alumnos por un automático, repetición del ganador y alta por administración | Windows y WSL · PostgreSQL 17 | verificada | [P05](docs/evidencias/P05/carrera.md) |
| RF10 | Reversión, cambio con saldo cero y cancelación | Windows y WSL · PostgreSQL 17 | verificada | [P06](docs/evidencias/P06/pruebas.md) |
| RF11 | Fecha, estado, docente y vehículo. Filtro de vehículo tras recargar | Windows y WSL · PostgreSQL 17 | verificada | [P11](docs/evidencias/P11/entrega.md) |
| RF12 | Diez alumnos, lista inválida, ausencia y cierre repetido | Windows y WSL · PostgreSQL 17 | verificada | [P07](docs/evidencias/P07/pruebas.md) |
| RF13 | Cinco notas, comentario y lectura ajena | Windows y WSL · PostgreSQL 17 | verificada | [P07](docs/evidencias/P07/pruebas.md) |
| RF14 | Progreso y finalización con los dos objetivos | Windows y WSL · PostgreSQL 17 | verificada | [P07](docs/evidencias/P07/pruebas.md) |
| RF15 | Reseña, lectura persistente y recordatorio deduplicado | Windows y WSL · PostgreSQL 17 | verificada | [P08](docs/evidencias/P08/canal.md) |
| RF16 | Informe 1 clase, 50 % y 10 %. Auditoría de cierre único | Windows y WSL · PostgreSQL 17 | verificada | [P07](docs/evidencias/P07/pruebas.md) |
| RNF01 | 47 métodos protegidos, cinco cuentas y anónimo | Windows y WSL · PostgreSQL 17 | verificada | [P03](docs/evidencias/P03/pruebas.md) |
| RNF02 | Diez franjas y diez grupos nuevos, 20 solicitudes por lote. Cero solapes | Windows y WSL · PostgreSQL 17 | verificada | [P09](docs/evidencias/P09/carga.md) |
| RNF03 | p95 de lectura 57,74 ms y alta 68,43 ms con 4 CPU lógicas y 8 GiB | Windows · PostgreSQL 17.10 | verificada | [P09](docs/evidencias/P09/carga.md) |
| RNF04 | Teclado, etiquetas, errores y contraste mínimo medido 5,66 a 1. Alcance técnico | Windows y WSL · PostgreSQL 17 | verificada | [P09](docs/evidencias/P09/accesibilidad.md) |
| RNF05 | Chromium y Firefox en tres anchos. Recarga de fecha, transmisión y vehículo | Windows y WSL · PostgreSQL 17 | verificada | [P09](docs/evidencias/P09/accesibilidad.md) |
| RNF06 | Sesión activa 131 ms, respaldo 30,223 s y reconexión | Windows y WSL · PostgreSQL 17 | verificada | [P08](docs/evidencias/P08/canal.md) |
| RNF07 | Trivy sin secretos detectados. 83/83 transacciones observadas con auditoría | Windows y WSL · PostgreSQL 17 | verificada | [P10](docs/evidencias/P10/conciliacion.md) |
| RNF08 | 996/1020 líneas Java y 5/5 funciones de reserva Angular | Windows y WSL · PostgreSQL 17 | verificada | [P10](docs/evidencias/P10/entrega.md) |
| RNF09 | Compose desde cero y restauración WSL en 2 s. Windows en 3,71 s | Windows y WSL · PostgreSQL 17 | verificada | [P10](docs/evidencias/P10/entrega.md) |
| RNF10 | #2 bloqueado. #10 candidato sin HIGH/CRITICAL detectados | Windows y WSL · PostgreSQL 17 | verificada | [P10](docs/evidencias/P10/entrega.md) |

2026-12-20T02:56:15.4853793-05:00 · P00/P01 · Instalación aislada y ng new + npm ci completados (0). Preparados JDK, wrapper y clúster. Sigue la compilación e integración. Véase el inventario.

2026-12-20T03:04:58.4029205-05:00 · P03–P09 · node infra/test-service.mjs (0): carrera por teoría 201/409, sustitución y reversión, cierre incompleto rechazado, cinco notas, avance +1, reseña, aviso, informe, auditoría y revocación. Playwright Chromium 360: 2/2. PostgreSQL: cero prácticas huérfanas. Sigue matriz completa y medición.


2026-12-20T10:31:43.282100-05:00 · Reanudación P09–P11. Se conservó el trabajo local pendiente sobre db61f85. df-jenkins status confirmó FAILURE en #2. El análisis de los últimos 300 s de la segunda carga arroja p95 de servidor de 19 ms en lectura y 91 ms en escritura. Sigue separar las dependencias parcheadas y medir de nuevo desde cliente.

2026-12-20 10:42 -05 · P09/P10 · Carga y recuperación Windows con V4 finalizadas (0). p95 de 42,70 y 62,84 ms, 0 errores. Restauración en 3,71 s. Jenkins #3 rechazado por calidad. Véanse [mediciones](docs/evidencias/P09/carga.md) y [controles](docs/evidencias/P10/entrega.md).

2026-12-20 10:46 -05 · P08–P10 · Commit c4fb648. Windows, bootJar check (0) y Playwright (0) con 15 recorridos aprobados y 9 combinaciones de captura o carrera fuera de alcance. Jenkins #4 (1) subió a 82,3 % de cobertura nueva, con 5 observaciones. El ensayo Linux ampliado con test-group.mjs (0) concilió 1 clase de 10, 50 % de ocupación y 10 % de ausencia. Ticket y revocación verificados, evento en 35 ms. Continúa validación tras refactorizar las funciones y definir los proyectos de navegador específicos.

2026-12-20 10:52 -05 · P09–P11 · [Jenkins #5](http://127.0.0.1:18081/job/DriveFlow/5/) sobre 6043fb4 terminó en SUCCESS (0). Candidato e imágenes sin HIGH/CRITICAL detectados. Salud validada desde Windows con `./infra/demo.ps1 salud`. Se detuvo el perfil Windows histórico. La demo privada en 18446 permanece en marcha. Repetir con 1318cdb, 866f958 y el ensayo de recuperación Linux.

2026-12-20 10:58 -05 · P03–P11 · [Jenkins #6](http://127.0.0.1:18081/job/DriveFlow/6/) d0e798b SUCCESS (0). Copia, promoción y prueba de acceso Windows (0). Se añadieron ensayos de límites de autorización, disponibilidad parcial, 20 lotes con eventos nuevos y graduación, todos con salida 0. Sigue incluir el vehículo en el filtro de agenda en administración y repetir el pipeline.

2026-12-20 11:02 -05 · P09/P10 · La revisión 1d05334 pasó 30 pruebas Vitest en Windows. Jenkins #7 registró 84,1 % en SonarQube con cero observaciones y duplicación nueva. El recorrido de teclado de la demo d0e798b devolvió 0. Se inició una carga del JAR histórico 1d05334 en df_load_d860b6a672 con afinidad 0xF y 8 GiB compartidos. Esperar la medición completa y el nuevo despliegue antes de cerrar.

2026-12-20 11:05 -05 · P09/P10 · #7 falló en el selector del nuevo filtro administrativo. Se interrumpieron las repeticiones tras reproducir el fallo. El control impidió que cambiara la versión d0e798b. Se corrigió el selector y se inició de nuevo la validación completa. Véase [entrega](docs/evidencias/P10/entrega.md).

2026-12-20 11:07 -05 · P09 · `./infra/test-load-capped.ps1` (0), [salida limitada](docs/evidencias/P09/limites.txt). Disponibilidad p95 57,74 ms y alta p95 68,43 ms. 31 conflictos y ningún error. El wrapper Windows descargó y validó Gradle 9.6.0 con JDK 21.0.12. Falta confirmar la promoción con la corrección de Playwright.

2026-12-20 11:10 -05 · P09–P11 · [Jenkins #8](http://127.0.0.1:18081/job/DriveFlow/8/) SUCCESS (0) en 87de2e7. Restauración en 2 segundos, filtros y persistencia aprobados en ambos navegadores. El ensayo deliberado con ID incorrecto rechazó la promoción y dejó el contenedor intacto. Confirmada la salud TLS y los tres accesos después del despliegue. Perfil histórico apagado, aplicación y PostgreSQL de demo activos en WSL.

## Límites de la revisión

- La [conciliación de auditoría](docs/evidencias/P10/conciliacion.md) abarca las transacciones de negocio del conjunto desechable. La matriz de métodos HTTP usa recursos representativos, con y sin titularidad.
- La evaluación técnica de accesibilidad se limita a los [54 estados comprobados](docs/evidencias/P09/accesibilidad.md). No acredita conformidad WCAG AA. Faltan pruebas especializadas con tecnologías de asistencia y dispositivos reales.
- El entorno CI reutiliza un agente privado con un ejecutor. La distribución tiene 5 GB. El ensayo de 8 GiB compartidos se ejecutó en Windows. Los locks históricos conservan sus detecciones de Trivy y se reservan para ensayos aislados.
- El servidor usa Spring JDBC y Flyway. La agenda serializa escrituras mediante un bloqueo asesor común. Ver [decisiones](docs/decisiones/entrega.md) y [concurrencia](docs/decisiones/agenda.md). No se ha autorizado ni efectuado una publicación externa.

## Reanudación técnica del 20 de diciembre

12:54 -05 · P03, P04, P09 y P10. La rama codex/driveflow estaba limpia sobre 508665f al reanudar. [El usuario reportó aprobada la guía manual](docs/evidencias/P11/reporte-usuario.md). Se revisaron los pendientes de autorización, cruces, accesibilidad y auditoría. Sigue una matriz de API con PostgreSQL desechable. La demo aprobada queda fuera de las escrituras de prueba.

12:59 -05 · P03 y P10. Gradle candidato con Testcontainers y JaCoCo (0) tras corregir la paginación del ensayo. 47 operaciones protegidas, 291 solicitudes autenticadas, 32 comandos conciliados. Sigue P04 con series, continuidad y conflictos.

13:01 -05 · P04. [Calendario](docs/evidencias/P04/pruebas.md) y [formulario de flota](docs/evidencias/P04/formulario-flota.md) en la misma línea de integración. Testcontainers (0), 52 fechas, 4/2/4 y reversión de serie. Próximo control de interfaz y ensayo negativo separado.

15:45 -05 · P10. Se retomó la sesión con el resultado de Testcontainers de las 13:01. Commit a865412 a las 15:43. [Ensayo negativo](docs/evidencias/P10/negativo.md) en trabajo aislado (FAILURE esperado, lanzador 0). La demo siguió en 87de2e7. Siguiente paso, validar y promocionar la rama de integración con copia privada.

15:49 -05 · P09/P10. Jenkins #9 de 41b91c8 (1). 41 pruebas Angular y 994/1018 líneas Java. SonarQube midió 87,1 % nuevo y 0 % de duplicación. Bloqueó por dos literales repetidos de CalendarAdmin y complejidad 25 en el comando de catálogo. Se extrajeron las constantes y la validación numérica. Sigue comprobar la interfaz y repetir todos los controles.

15:52 -05 · P04/P09. Ensayo aislado del JAR de #9. El primer arranque auxiliar falló al copiar el inicializador de PostgreSQL desde Windows. Se usó la copia Linux con permisos y saltos de línea Git. Los selectores por atributo no encontraban campos dinámicos. Con etiquetas y rol combobox, el reintento interno completó 54 estados sin infracciones automáticas y cuatro tarjetas de jornadas tras recarga. El lanzador de diagnóstico conservó salida 1 del primer intento. La imagen de diagnóstico no se promocionó. Se aisló la decoración de próxima clase para medir el contraste y se retiró el selector redundante de docente. Sigue Jenkins completo.

15:59 -05 · P03/P04/P09/P10. [Jenkins #10](http://127.0.0.1:18081/job/DriveFlow/10/) de 0dd5bc6 SUCCESS (0). Los controles incluyeron 41 pruebas Angular, 5 Java, 15 Playwright, 54 estados de accesibilidad y 83 transacciones conciliadas. SonarQube 86,9 % nuevo y cero observaciones. Trivy sin HIGH/CRITICAL en candidato e imágenes de demo. Recuperación de la base temporal en 2 s. Copia privada verificada antes de promocionar.

15:59:57 -05 · P11. `./infra/demo.ps1 estado` y `./infra/demo.ps1 salud` (0). Ambos contenedores sanos. Coincidieron la revisión del agente, la etiqueta, el ID de imagen y los seis recursos JS/CSS. La consulta de solo lectura confirmó idéntica [huella](docs/evidencias/P10/entrega.md) y el mismo volumen. Solo se añaden informes y documentación después de esa revisión.
