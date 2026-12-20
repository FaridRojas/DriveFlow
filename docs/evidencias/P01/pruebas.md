# Compilación y salud

20 de diciembre de 2026. En Windows, `npm run build` con la CLI local, Gradle 9.6.0 `bootJar check` y `./infra/start.ps1` devolvieron 0. La API y las rutas Angular se sirven en el mismo puerto. `curl.exe --cacert "$env:LOCALAPPDATA/DriveFlow/demo.crt" https://localhost:18443/actuator/health` devuelve UP. La pantalla de acceso consulta este recurso. La integración Linux utiliza el wrapper con SHA-256 y JDK 21.0.12+8. [Herramientas](../P00/inventario.md).
