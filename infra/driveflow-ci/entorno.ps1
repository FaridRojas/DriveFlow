param(
    [ValidateSet('estado','iniciar','probar','pipeline','registro')]
    [string] $Accion = 'estado'
)
$ErrorActionPreference = 'Stop'
$env:WSL_UTF8 = '1'
$Distro = 'DriveFlow-CI'
switch ($Accion) {
    'iniciar' {
        wsl.exe -d $Distro -u root -- systemctl start docker driveflow-jenkins driveflow-agent driveflow-sonar
        if ($LASTEXITCODE -ne 0) { throw 'No se pudo iniciar el entorno' }
        Write-Output 'Servicios en arranque. Consultar el estado al terminar la inicialización.'
        Write-Output 'Mantén esta sesión abierta durante el trabajo. Para salir escribe exit.'
        wsl.exe -d $Distro -u runner -- bash -l
    }
    'estado' {
        wsl.exe -d $Distro -u runner -- docker version --format '{{.Server.Version}}'
        wsl.exe -d $Distro -u runner -- docker compose version
        wsl.exe -d $Distro -u root -- /usr/local/sbin/df-jenkins status
        wsl.exe -d $Distro -u runner -- curl -fsS --max-time 6 http://127.0.0.1:19000/api/system/status
    }
    'probar'   { wsl.exe -d $Distro -u root -- /usr/local/sbin/df-jenkins smoke }
    'pipeline' { wsl.exe -d $Distro -u root -- /usr/local/sbin/df-ci }
    'registro' { wsl.exe -d $Distro -u root -- /usr/local/sbin/df-jenkins log }
}
if ($LASTEXITCODE -ne 0) { throw "No se completó la operación $Accion. Revisar el estado de los servicios." }
