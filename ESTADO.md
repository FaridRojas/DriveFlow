# DriveFlow · Registro de ejecución

Se inició el trabajo en la copia independiente de DriveFlow. Los resultados se registran cuando se comprueban.

**Siguiente acción** — Construir el candidato con dependencias corregidas, ejecutar Jenkins y repetir el arranque y las pruebas de aceptación.

Valores de estado permitidos: pendiente, en curso, parcial, bloqueada, verificada. No marcar como verificada una fase con controles obligatorios pendientes.

| Fase | Objetivo | Estado | Evidencia, bloqueo o siguiente paso |
|---|---|---|---|
| P00 | Herramientas, aislamiento y compatibilidad | en curso | [Inventario inicial](docs/evidencias/P00/inventario.md) |
| P01 | Estructura, compilación y salud | parcial | Compilación Angular y bootJar. Salud HTTPS con PostgreSQL en 127.0.0.1. |
| P02 | Flyway, Testcontainers y datos demo | parcial | [Flyway y BD01–BD10](docs/evidencias/P02/migracion.md). BD11 y ServiceIT aprobados en Jenkins #2. |
| P03 | Cuentas y permisos | parcial | Acceso tres perfiles, renovación y revocación. Revisar matriz de autorización. |
| P04 | Catálogos, jornadas y disponibilidad | parcial | Catálogos y disponibilidad conectados. Ampliar pruebas de límites. |
| P05 | Primera reserva práctica en Angular | parcial | [Carrera de dos alumnos](docs/evidencias/P05/carrera.md), idempotencia, aislamiento y reserva desde Chromium 360. |
| P06 | Teoría, cambio atómico y cancelación | parcial | Última plaza, cambio fallido atómico y cancelación comprobados con infra/test-service.mjs. |
| P07 | Asistencia, evaluación y progreso | parcial | Cierre, notas, progreso y reseña probados con datos reales de demo. |
| P08 | Notificaciones y WebSocket | parcial | Buzón persistente probado. [Canal verificado](docs/evidencias/P08/canal.md). Falta ensayar recordatorio. |
| P09 | Indicadores, accesibilidad y carga | parcial | Indicadores y auditoría consultados. [12 pruebas y dos cargas](docs/evidencias/P09/carga.md). |
| P10 | Jenkins, seguridad y recuperación | parcial | Docker 29.7.1 y Compose 5.2.0 confirmados en WSL. [Restauración aprobada, Trivy bloqueó Jenkins #2](docs/evidencias/P10/entrega.md). |
| P11 | Instalación limpia y entrega | parcial | Demo Windows disponible. Completar reproducibilidad y documentación. |

## Bitácora

Añadir una entrada por sesión o intento sustancial con fecha real, fase, requisito, archivos, prueba, código de salida, resultado, riesgo y próxima acción. Enlazar el commit únicamente si existe.

| Fecha real | Fase / RF | Prueba o modificación | Resultado | Enlace | Próximo paso |
|---|---|---|---|---|---|
| 2026-12-20T02:50:52.0893711-05:00 | P00 | Paquete, Git independiente, Node, npm y PostgreSQL | Verificados 18 archivos e inventario inicial | [Registro](docs/evidencias/P00/inventario.md) | Aislar JDK, Gradle y arrancar P01 |

## Matriz de aceptación

Guardar en docs/evidencias/ una fila por requisito y vínculos a resultados reproducibles. Diferenciar revisión por agente y revisión humana.

| ID | Prueba | Entorno y versión | Resultado | Evidencia |
|---|---|---|---|---|
| RF01 | | | pendiente | |
| RF02 | | | pendiente | |
| RF03 | | | pendiente | |
| RF04 | | | pendiente | |
| RF05 | | | pendiente | |
| RF06 | | | pendiente | |
| RF07 | | | pendiente | |
| RF08 | | | pendiente | |
| RF09 | | | pendiente | |
| RF10 | | | pendiente | |
| RF11 | | | pendiente | |
| RF12 | | | pendiente | |
| RF13 | | | pendiente | |
| RF14 | | | pendiente | |
| RF15 | | | pendiente | |
| RF16 | | | pendiente | |
| RNF01 | | | pendiente | |
| RNF02 | | | pendiente | |
| RNF03 | | | pendiente | |
| RNF04 | | | pendiente | |
| RNF05 | | | pendiente | |
| RNF06 | | | pendiente | |
| RNF07 | | | pendiente | |
| RNF08 | | | pendiente | |
| RNF09 | | | pendiente | |
| RNF10 | | | pendiente | |

2026-12-20T02:56:15.4853793-05:00 · P00/P01 · Instalación aislada y ng new + npm ci completados (0). Preparados JDK, wrapper y clúster. Sigue la compilación e integración. Véase el inventario.

2026-12-20T03:04:58.4029205-05:00 · P03–P09 · node infra/test-service.mjs (0): carrera por teoría 201/409, sustitución y reversión, cierre incompleto rechazado, cinco notas, avance +1, reseña, aviso, informe, auditoría y revocación. Playwright Chromium 360: 2/2. PostgreSQL: cero prácticas huérfanas. Sigue matriz completa y medición.


2026-12-20T10:31:43.282100-05:00 · Reanudación P09–P11. Se conservó el trabajo local pendiente sobre db61f85. df-jenkins status confirmó FAILURE en #2. El análisis de los últimos 300 s de la segunda carga arroja p95 de servidor de 19 ms en lectura y 91 ms en escritura. Sigue separar las dependencias parcheadas y medir de nuevo desde cliente.

2026-12-20 10:42 -05 · P09/P10 · Carga y recuperación Windows con V4 finalizadas (0). p95 de 42,70 y 62,84 ms, 0 errores. Restauración en 3,71 s. Jenkins #3 rechazado por calidad. Véanse [mediciones](docs/evidencias/P09/carga.md) y [controles](docs/evidencias/P10/entrega.md).

2026-12-20 10:46 -05 · P08–P10 · Commit c4fb648. Windows, bootJar check (0) y Playwright (0) con 15 recorridos aprobados y 9 combinaciones de captura o carrera fuera de alcance. Jenkins #4 (1) subió a 82,3 % de cobertura nueva, con 5 observaciones. El ensayo Linux ampliado con test-group.mjs (0) concilió 1 clase de 10, 50 % de ocupación y 10 % de ausencia. Ticket y revocación verificados, evento en 35 ms. Continúa validación tras refactorizar las funciones y definir los proyectos de navegador específicos.

2026-12-20 10:52 -05 · P09–P11 · [Jenkins #5](http://127.0.0.1:18081/job/DriveFlow/5/) sobre 6043fb4 terminó en SUCCESS (0). Candidato e imágenes sin HIGH/CRITICAL detectados. Salud validada desde Windows con `./infra/demo.ps1 salud`. Se detuvo el perfil Windows histórico. La demo privada en 18446 permanece en marcha. Repetir con 1318cdb, 866f958 y el ensayo de recuperación Linux.
