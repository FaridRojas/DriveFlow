# Seguridad de DriveFlow

[Volver al proyecto](README.md) · [Operación local](docs/operacion-local.md) · [Controles de entrega](docs/evidencias/P10/entrega.md#resultados-de-jenkins-10)

## Alcance y versiones

DriveFlow es una demostración de una academia ficticia. Los usuarios de ejemplo tienen direcciones en `example.invalid` y los ensayos se ejecutan con datos sintéticos. Mantén la aplicación, la base de datos y los servicios de integración en el entorno de prueba. Evita cargar datos de personas reales.

Para repetir las pruebas de la entrega usa `node infra/stage.mjs` en un clon limpio y los archivos de `build/candidate`. Las dependencias de referencia que permanecen en el árbol original presentan [hallazgos conocidos](docs/evidencias/P10/entrega.md#resultados-de-jenkins-10). El análisis registrado corresponde a las versiones y la fecha de esa ejecución.

## Antes de compartir cambios

- Genera las credenciales de prueba fuera del repositorio. Las rutas de secretos en [Compose](compose.yaml) son referencias a archivos locales.
- Revisa los archivos preparados con `git diff --cached --stat` y `git diff --cached`. Comprueba también las capturas, los videos y los metadatos de los documentos.
- Revisa que los ejemplos y trazas omitan cookies, cabeceras de autorización, claves privadas, datos personales y copias de bases de datos.
- Para analizar el contenido de la copia de trabajo con Trivy, ejecuta `trivy fs --scanners secret --exit-code 1 .`. El [control de Jenkins](infra/scan.sh) también examina la versión de entrega y las imágenes. El análisis de archivos actuales no cubre por sí solo versiones anteriores.

## Comunicación de incidentes

Si observas una posible exposición, avisa al propietario por un canal privado. Indica la revisión, la ruta del archivo y una descripción del problema con datos ficticios. Evita reproducir el secreto en incidencias, comentarios o capturas. Si una credencial tuya quedó expuesta, revócala en el servicio correspondiente y reemplázala antes de volver a usar la integración.
