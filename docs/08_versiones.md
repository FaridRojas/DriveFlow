# Versiones de junio y julio de 2026

La referencia va del 1 de junio al 31 de julio de 2026, inclusive. Preferir versiones estables publicadas dentro del período para cada componente. No introducir software posterior en el perfil histórico. Documentar toda excepción anterior y mantener las fechas reales del trabajo.

|Componente|Versión objetivo|Fecha de publicación de referencia|
|---|---|---|
|Angular, CLI y Build|22.1.0 / 22.1.2|29 y 30 de julio. Material, CDK y compiler-cli siguen la versión 22.1.0.|
|Node.js y npm|24.18.1 / 11.19.0|29 de julio según las notas de Node y el registro npm. Fijar npm por separado.|
|FullCalendar + Angular|7.0.2|24 de julio. Ambos paquetes en la misma versión. temporal-polyfill 1.0.2 del 27 de julio.|
|Vitest y cobertura V8|4.1.10|6 de julio. jsdom 30.0.1 del 29 de julio.|
|Playwright Test|1.62.1|30 de julio. Usar las revisiones de navegador asociadas y registrar sus versiones.|
|JDK 21 y Gradle|21.0.12 / 9.6.0|21 de julio y 18 de junio. Usar distribución y suma de comprobación verificadas.|
|Spring Boot|4.1.0|10 de junio. Con Security 7.1.0 e Hibernate 7.4.1.Final, ambos del 9 de junio.|
|JDBC y Flyway|42.7.13 / 12.11.0|6 y 9 de julio. Incluir flyway-core y flyway-database-postgresql con la misma versión.|
|JUnit y JaCoCo|6.1.2 / 0.8.15|12 de julio y 4 de junio. Alinear JUnit con su BOM.|
|Bouncy Castle|1.85|12 de julio. Proveedor de Argon2 para Spring Security si se requiere.|
|Git y Jenkins LTS|2.55.0 / 2.568.1|29 de junio y 8 de julio. En Windows, Git 2.55.0.windows.1.|
|Docker y Compose|29.7.1 / 5.2.0|31 de julio y 23 de junio. Versiones del motor y del complemento.|
|SonarQube y Trivy|26.7.0.124771 / 0.72.0|8 de julio y 30 de junio.|

> Validación pendiente. El conjunto Java y la infraestructura son versiones objetivo. Verificar su resolución y compatibilidad en P00 a P02 y P10 antes de declarar que el proyecto compila o está desplegado.

# Excepciones y controles de versión

Exigir que absolutamente todo se haya publicado durante esos 61 días impediría construir esta combinación estable. Conservar una lista explícita de excepciones. No ocultarlas tras rangos abiertos ni atribuir al proyecto una fecha anterior.

|Componente anterior|Fecha|Por qué se conserva|
|---|---|---|
|PostgreSQL 17.10|14 may 2026|La versión 17.11 llegó el 13 de agosto. La 17.10 es la revisión de esa rama que estaba disponible durante el bimestre.|
|TypeScript 6.0.3|16 abr 2026|Angular 22 requiere TypeScript desde 6.0 hasta antes de 6.1. Esta publicación estable cubre el intervalo.|
|RxJS 7.8.2 y tslib 2.8.1|22 feb 2025 y 31 oct 2024|Dependencias estables compatibles con Angular sin otra publicación estable de esas líneas dentro de la ventana.|
|Mockito 5.23.0 y Testcontainers 2.0.5|11 mar y 20 abr 2026|Versiones gestionadas por Spring Boot 4.1.0. Verificar el resultado con dependencyInsight.|
|SonarScanner CLI 8.1.0.6389|21 abr 2026|Versión previa del escáner. Comprobar compatibilidad y evitar descargar componentes posteriores automáticamente.|

## Cómo fijar todo lo demás

1. En npm partir del package-lock.json incluido. Para una dependencia nueva resolver con --before=2026-07-31T23:59:59Z y versión exacta. Verificar su campo time en npm. Usar npm ci para las instalaciones posteriores.
2. En Gradle importar la plataforma de Spring Boot, alinear JUnit y fijar las versiones propuestas. Verificar los ajustes respecto al BOM, en especial JDBC, JUnit y Flyway. Activar lockAllConfigurations, generar locks, verificar checksums y revisar árbol transitivo y plugins.
3. Inventariar plugins Jenkins, bibliotecas de ejecución, imágenes base y navegadores. Comprobar fecha, origen, arquitectura y digest real. Una etiqueta de imagen puede haber sido reconstruida después del corte. Si no se consigue el digest histórico, señalarlo pendiente.
4. Nunca bajar la seguridad del equipo ni falsificar el reloj. Aislar el perfil histórico. Usar avisos de vulnerabilidades actuales y detener la promoción si hay riesgo. Para publicar, probar un perfil separado con parches vigentes y documentar el cambio.

> Descripción para el portafolio. «DriveFlow usa una base tecnológica disponible a julio de 2026, con dependencias fijadas y excepciones documentadas». Indicar aparte el período real de implementación.

# Fuentes para reproducir las decisiones

Los enlaces abren las publicaciones originales y los registros usados para seleccionar las versiones. La columna de fecha de cada dependencia debe corresponder a su publicación, no a su fecha de instalación.

## Frontend y compilación

- [Compatibilidad oficial de Angular](https://angular.dev/reference/versions) · [Historial de Angular en npm](https://registry.npmjs.org/@angular%2fcore) · [TypeScript en npm](https://registry.npmjs.org/typescript)
- [Node.js 24.18.1](https://nodejs.org/en/blog/release/v24.18.1) · [Configuración de npm y opción before](https://docs.npmjs.com/cli/v11/using-npm/config/#before) · [FullCalendar para Angular](https://registry.npmjs.org/@fullcalendar%2fangular/7.0.2)
- [JDK 21.0.12](https://www.oracle.com/java/technologies/javase/21-0-12-relnotes.html) · [Gradle 9.6.0](https://docs.gradle.org/9.6.0/release-notes.html) · [Bloqueo de dependencias en Gradle](https://docs.gradle.org/current/userguide/dependency_locking.html)
- [Spring Boot 4.1.0](https://spring.io/blog/2026/06/10/spring-boot-4/) · [Plataforma de dependencias de Spring Boot](https://repo.maven.apache.org/maven2/org/springframework/boot/spring-boot-dependencies/4.1.0/spring-boot-dependencies-4.1.0.pom) · [Requisitos de la rama 4.1](https://docs.spring.io/spring-boot/4.1/system-requirements.html)

## PostgreSQL y controles de acceso

- [PostgreSQL 17.10](https://www.postgresql.org/docs/release/17.10/) · [PostgreSQL 17.11](https://www.postgresql.org/docs/release/17.11/) · [Intervalos y exclusión](https://www.postgresql.org/docs/17/rangetypes.html#RANGETYPES-CONSTRAINT) · [btree_gist](https://www.postgresql.org/docs/17/btree-gist.html) · [Bloqueos](https://www.postgresql.org/docs/17/explicit-locking.html)
- [Spring Security y CSRF](https://docs.spring.io/spring-security/reference/servlet/exploits/csrf.html) · [OWASP sobre autorización](https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html) · [Contraseñas](https://cheatsheetseries.owasp.org/cheatsheets/Password_Storage_Cheat_Sheet.html) · [API REST](https://cheatsheetseries.owasp.org/cheatsheets/REST_Security_Cheat_Sheet.html) · [WebSocket](https://cheatsheetseries.owasp.org/cheatsheets/WebSocket_Security_Cheat_Sheet.html)
- [Criterios de accesibilidad WCAG 2.2](https://www.w3.org/TR/WCAG22/) · [Avisos de Spring](https://spring.io/security/) · [Avisos de Jenkins](https://www.jenkins.io/security/advisories/)

## Infraestructura y entrega

- [Git 2.55.0](https://code.googlesource.com/git/%2B/refs/tags/v2.55.0) · [Git para Windows](https://github.com/git-for-windows/git/releases/tag/v2.55.0.windows.1) · [Jenkins LTS](https://www.jenkins.io/changelog-stable/) · [Uso de Jenkinsfile](https://www.jenkins.io/doc/book/pipeline/jenkinsfile/)
- [Docker Engine 29](https://docs.docker.com/engine/release-notes/29/) · [Docker Compose 5.2.0](https://github.com/docker/compose/releases/tag/v5.2.0) · [SonarQube](https://github.com/SonarSource/sonarqube/releases/tag/26.7.0.124771) · [Trivy 0.72.0](https://github.com/aquasecurity/trivy/releases/tag/v0.72.0)

## Evidencia incluida y pendiente

La prueba local aplicó la migración en PostgreSQL 17.10, ejecutó diez comprobaciones reversibles y verificó la exclusión de vehículo entre dos conexiones. También se resolvió el archivo de bloqueo de npm y se ensayó una instalación aislada con los scripts de paquetes desactivados. Una plantilla vacía de Angular compiló en producción y pasaron sus dos pruebas de ejemplo con Vitest.

El archivo baseline/versiones.csv amplía la procedencia por componente. Dot debe completar el inventario de imágenes, binarios y plugins efectivos de su entorno. Ninguna de estas comprobaciones equivale a una aplicación terminada ni a un pipeline aprobado.

## Versiones efectivas de entrega del 20 de diciembre de 2026

El histórico conserva baseline y los locks en frontend y backend. La compilación del candidato usa [un directorio independiente](../infra/candidate/) debido al bloqueo de [Trivy en #2](evidencias/P10/entrega.md). Los siguientes cambios posteriores al corte se aplican al candidato local.

| Componente | Referencia | Candidato de demo |
|---|---|---|
| Angular y CLI | 22.1.0 y CLI 22.1.2 | Angular, CLI, CDK y Material 22.2.1 |
| Spring MVC | 7.0.8 | 7.0.9 |
| Tomcat embebido | 11.0.22 | 11.0.25 |
| Jackson Databind | 3.1.4 | 3.1.7 |
| PostgreSQL | 17.10 en Windows y Testcontainers | 17.12-local, volumen propio |
| Java | Temurin 21.0.12+8 para compilar | 21.0.13.1 en la imagen de ejecución |

Se mantienen Spring Boot 4.1.0, JUnit 6.1.2, JaCoCo 0.8.15, Flyway 12.11.0, Gradle 9.6.0, Node 24.18.1 y npm 11.19.0. Las versiones del entorno y complementos están en [el inventario](evidencias/P00/inventario.md). Las dos recetas de las bases de demo se conservan en [infra/driveflow-ci](../infra/driveflow-ci/). Las etiquetas locales identifican los resultados del entorno, que deben volver a escanearse al reconstruir.

## Herramienta auxiliar de accesibilidad

El ensayo desechable incorpora axe-core 4.12.1 de 10 de junio de 2026. Se obtuvo la fecha del registro oficial mediante `npm view axe-core time --json`. Su [lock independiente](../infra/a11y/package-lock.json) conserva la integridad del paquete. El agente lo instala con `npm ci --ignore-scripts --no-audit --no-fund` en infra/a11y antes de los escaneos. No se incorpora al JAR ni se modifica el bloqueo histórico o el del candidato.
