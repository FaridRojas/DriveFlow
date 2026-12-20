# DriveFlow · Encargo de desarrollo para Dot

## Mensaje listo para pegar

> Implementa el MVP completo de DriveFlow siguiendo INICIO_DOT.md, ESTADO.md y los ocho documentos de docs/. Trabaja dentro de una carpeta exclusiva de DriveFlow. Empieza por P00 y avanza hasta P11 sin esperar mi aprobación entre fases. Usa el perfil de versiones de junio y julio de 2026, las excepciones documentadas, el lock de npm y la migración SQL incluidos. Conserva las fechas reales del trabajo. Prioriza una reserva funcional para dos usuarios en P05 y luego completa los tres perfiles. Escribe y ejecuta las pruebas de cada fase, guarda evidencia y actualiza ESTADO.md para poder reanudar. Si algo falla, diagnostica, corrige y sigue con el trabajo independiente. Al final deja una demo local, instrucciones de arranque y una lista honesta de lo probado y lo pendiente. No publiques, envíes datos a terceros, alteres otros proyectos ni reemplaces herramientas globales.

## Lectura y orden de autoridad

1. [Estado y próxima acción](ESTADO.md). Cambiar solo las filas trabajadas y conservar el historial de intentos.
2. [Funciones y reglas](docs/01_producto.md) y [frontend Angular](docs/02_angular.md). Estos archivos especifican el alcance de la primera entrega.
3. [Arquitectura, privacidad y controles](docs/03_arquitectura.md), [modelo e invariantes](docs/04_datos.md) y [contrato HTTP](docs/05_api.md).
4. [Orden de ejecución](docs/06_ejecucion.md) y [pruebas, Jenkins y entrega](docs/07_calidad.md). Mantener un solo flujo de trabajo sin ceremonias ágiles.
5. [Perfil de versiones](docs/08_versiones.md) y [matriz verificable](baseline/versiones.csv). Revisarlos antes de ejecutar generadores.
6. [SQL de referencia](db/V1__driveflow.sql), [diagrama](db/modelo.mmd) y [procedimiento de prueba](db/VALIDACION.md). Los archivos de baseline/frontend son un punto de partida, no una aplicación ya creada.

## Dónde y cómo trabajar

- Si la carpeta está dentro de un repositorio editorial o ajeno, usar una copia extraída en un directorio independiente de proyectos. Nunca lanzar git add, commit, clean o reset en un repositorio superior. Reanudar la copia existente de DriveFlow si ya hay trabajo. No sobrescribir carpetas de terceros.
- Mantener los documentos en la raíz de trabajo con sus rutas relativas. El PDF es de consulta. Si surge una discrepancia, dejar constancia y mantener los documentos editables sincronizados con el cambio probado.
- Trabajar en local. Usar Git con cambios pequeños y fechas auténticas. No configurar identidades ficticias. Si no hay credenciales o permisos para un servicio, avanzar en lo independiente. Sin envíos externos, cambios destructivos, despliegues públicos ni modificación de programas globales.
- Ante dudas de producto reversibles, aplicar las reglas R01 a R06 y registrar las suposiciones. No inventar datos de personas ni resultados de revisiones humanas. Si no es posible ejecutar una comprobación obligatoria, marcar la fase parcial o bloqueada.

## Primeros comandos para el frontend

Desde la raíz aislada y con Node 24.18.1 y npm 11.19.0 disponibles localmente, comprobar que frontend/ aún no existe antes de generar. Ejemplo en PowerShell para una carpeta nueva.

```powershell
node --version
npm.cmd --version
Push-Location baseline/frontend
try {
    npm.cmd ci --ignore-scripts --no-audit --no-fund
    if ($LASTEXITCODE -ne 0) { throw "Falló la instalación de la CLI" }
} finally {
    Pop-Location
}
if (Test-Path -LiteralPath frontend) { throw "Ya hay una carpeta frontend. Revisar y reanudar sin sobrescribir." }
& ./baseline/frontend/node_modules/.bin/ng.cmd new driveflow-web --directory frontend --standalone --routing --style=scss --strict --ssr=false --skip-install --skip-git --defaults --interactive=false
if ($LASTEXITCODE -ne 0) { throw "Falló la generación" }
Copy-Item -LiteralPath baseline/frontend/package.json,baseline/frontend/package-lock.json -Destination frontend/
Push-Location frontend
try {
    npm.cmd ci --no-audit --no-fund
    if ($LASTEXITCODE -ne 0) { throw "Falló npm ci" }
    npm.cmd run build
    if ($LASTEXITCODE -ne 0) { throw "Falló la compilación" }
    npm.cmd test
    if ($LASTEXITCODE -ne 0) { throw "Fallaron las pruebas" }
} finally {
    Pop-Location
}
```

Excluir node_modules, dist, reportes con información sensible, bases, certificados y .env del control de versiones. En P01 separar las opciones de construcción de cada entorno.

## Qué debe contener la entrega de Dot

- Código frontend y backend enlazado a PostgreSQL, migraciones, semillas solo de demo, pruebas, compose.yaml, Dockerfile y Jenkinsfile.
- README con comandos para iniciar, probar y detener solo DriveFlow. Dejar las credenciales de demostración en un canal local excluido de Git.
- openapi.yaml, diagrama actualizado, inventario efectivo, auditoría de seguridad, decisiones de IA, resultados por requisito y pasos para reproducir la demo.
- Un resumen con las fases finalizadas, las parciales, la última verificación, limitaciones y siguiente acción. No afirmar que Jenkins pasó si solo se ejecutaron los comandos del agente.
