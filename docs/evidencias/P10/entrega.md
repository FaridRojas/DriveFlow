# Ensayos de entrega del 20 de diciembre de 2026

[Jenkins DriveFlow #1](http://127.0.0.1:18081/job/DriveFlow/1/) falló en la integración por la interpretación de una referencia con etiqueta y digest en Testcontainers 2.0.5. La corrección usa el repositorio oficial con digest y declara la compatibilidad PostgreSQL. En WSL la prueba arrancó una instancia real, validó Flyway dos veces y ejecutó BD01 a BD11. El ensayo de API en otra instancia nueva pasó reservas, carrera, reversión de cambio, cierre, progreso, perfiles, catálogos y canal en vivo. JaCoCo registró 279 líneas ejecutadas de 310 en esa revisión.

[Jenkins DriveFlow #2](http://127.0.0.1:18081/job/DriveFlow/2/) usó el commit db61f85. Superó compilación, pruebas con Testcontainers, calidad y construcción de la imagen. Trivy bloqueó la promoción con 12 hallazgos HIGH y 7 CRITICAL en el repositorio y 6 HIGH y 7 CRITICAL en el JAR empaquetado. Los componentes detectados en la aplicación fueron Tomcat embebido 11.0.22, Spring MVC 7.0.8 y Jackson 3.1.4. La base parcheada de PostgreSQL no tuvo hallazgos altos ni críticos en ese informe. El inventario histórico de PostgreSQL 17.10 registró 82 altos y uno crítico. Los tres informes de candidato y el histórico registraron cero secretos. Jenkins archivó el SBOM y los informes locales. Estos conteos corresponden a la base de avisos utilizada en esa ejecución.

La aplicación del perfil solicitado queda limitada a la demo local. La puerta permanece activa. Una promoción requiere un candidato con las dependencias corregidas, revisión de los hallazgos y una ejecución satisfactoria de las puertas.

## Recuperación

`./infra/restore-check.ps1` terminó con salida 0. Creó df_restore_68ce0d3f7470 con pg_restore en una transacción. Duración 5,45 s. Recuento de 25 usuarios y 14 reservas. Las horas prácticas asistidas/reservadas/libres fueron 1/1/198 y las teóricas 0/1/79. Las sumas de comprobación y estados de las migraciones V1 y V2 coincidieron. El origen continuó en su base y puerto. La bitácora registra también los ensayos posteriores.


## Reanudaci�n del 20 de diciembre de 2026

Jenkins #3 sobre 70707e5 pas� las pruebas Angular, Java y Testcontainers. SonarQube rechaz� el candidato por cobertura nueva de 58 % y 59 observaciones. La imagen no se promovi�. Se mantienen los umbrales y se ampl�an las pruebas.

`./infra/restore-check.ps1` devolvi� 0 en Windows. En 3,71 s restaur� en df_restore_47fb38b9e191 y compar� 26 usuarios, 37 reservas y las cuatro migraciones correctas. Saldos en orden completadas, reservadas, disponibles. Pr�ctica 2, 3, 198. Teor�a 0, 1, 79. Checksums V1 a V4 iguales en origen y copia (-1771130691, 548692488, 1360246159, -224571438).
