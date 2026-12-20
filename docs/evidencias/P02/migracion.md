# Clúster local
La ejecución del 20 de diciembre de 2026 a las 02:58 (Bogotá) migró una base vacía con Flyway 12.11.0. Se aplicaron V1 y V2. La salud HTTPS devolvió UP, con Hibernate 7.4.1.Final y PostgreSQL 17.10. La semilla produjo 25 cuentas. Con conexión al clúster de DriveFlow, `psql -X -v ON_ERROR_STOP=1 -f db/comprobar.sql` emitió BD01 a BD10, DO y ROLLBACK con salida 0.
