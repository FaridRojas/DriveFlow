# Control negativo en una rama independiente

20 de diciembre de 2026, 15:43–15:45 de Bogotá. Sobre a865412, `python infra/negative-branch.py` creó la rama local `codex/driveflow-negative-a8654128ab` con un índice temporal y el commit 8f9665e411eca16734c147d21e7193639289072c. La única diferencia fue NegativeGateTest.java. El checkout de trabajo se mantuvo en codex/driveflow. El Jenkinsfile fue idéntico.

`wsl.exe -d DriveFlow-CI -u root -- bash infra/negative-ci.sh codex/driveflow-negative-a8654128ab` sirvió solo esa rama en 127.0.0.1:19419 y creó un trabajo independiente con la configuración SCM de DriveFlow. El lanzador devuelve 0 únicamente si el fallo esperado y el aislamiento se verifican. El repositorio temporal de lectura se eliminó al salir. Se conserva la rama de evidencia sin fusionar.

[DriveFlow-Negative-8f9665e411 #1](http://127.0.0.1:18081/job/DriveFlow-Negative-8f9665e411/1/) terminó en FAILURE. Extracto del registro local

```
NegativeGateTest > deliberateFailure() FAILED
6 tests completed, 1 failed
Stage "Calidad" skipped due to earlier failure(s)
Stage "Imagen local" skipped due to earlier failure(s)
Stage "Identidad de la imagen" skipped due to earlier failure(s)
Stage "Seguridad" skipped due to earlier failure(s)
Stage "Ensayo local" skipped due to earlier failure(s)
Stage "Demo privada" skipped due to earlier failure(s)
Finished: FAILURE
```

La huella de Docker antes y después coincidió. Contenedor 3f63ffc5aa190a9ed6b49fc06f1fe023fc3092b46790b110b05d08c2d8881f39 en estado healthy, imagen sha256:c19d783bee7a9928316403d8418cc447724bd2d9bc2cb9be219cc5289d0b2c9b, etiqueta de la revisión 87de2e7692aaf4a1c83e0399604a498906349c2f. El trabajo de integración permaneció en #8.
