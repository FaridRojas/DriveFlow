# DriveFlow · Registro de ejecución

Se inició el trabajo en la copia independiente de DriveFlow. Los resultados se registran cuando se comprueban.

**Siguiente acción** — Completar el inventario de herramientas de P00 y preparar el primer arranque de P01.

Valores de estado permitidos: pendiente, en curso, parcial, bloqueada, verificada. No marcar como verificada una fase con controles obligatorios pendientes.

| Fase | Objetivo | Estado | Evidencia, bloqueo o siguiente paso |
|---|---|---|---|
| P00 | Herramientas, aislamiento y compatibilidad | en curso | [Inventario inicial](docs/evidencias/P00/inventario.md) |
| P01 | Estructura, compilación y salud | pendiente | |
| P02 | Flyway, Testcontainers y datos demo | pendiente | |
| P03 | Cuentas y permisos | pendiente | |
| P04 | Catálogos, jornadas y disponibilidad | pendiente | |
| P05 | Primera reserva práctica en Angular | pendiente | |
| P06 | Teoría, cambio atómico y cancelación | pendiente | |
| P07 | Asistencia, evaluación y progreso | pendiente | |
| P08 | Notificaciones y WebSocket | pendiente | |
| P09 | Indicadores, accesibilidad y carga | pendiente | |
| P10 | Jenkins, seguridad y recuperación | pendiente | |
| P11 | Instalación limpia y entrega | pendiente | |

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
