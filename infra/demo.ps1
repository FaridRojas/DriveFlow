param([ValidateSet('estado','iniciar','detener','clave','salud')] [string]$Accion='estado')
$ErrorActionPreference='Stop'
Push-Location "$PSScriptRoot/.."
try {
    if ($Accion -eq 'clave') {
        $secret = wsl.exe -d DriveFlow-CI -u runner -- cat /home/runner/.local/share/driveflow-demo/demo
        if ($LASTEXITCODE -or $secret -notmatch '^[0-9a-f]{64}$') { throw 'La demo no esta instalada' }
        Set-Clipboard -Value $secret.Trim()
        Remove-Variable secret
        Write-Output 'Clave de la demo copiada. Borra el portapapeles tras usarla.'
    } elseif ($Accion -eq 'salud') {
        $cert = wsl.exe -d DriveFlow-CI -u runner -- cat /home/runner/.local/share/driveflow-demo/demo.crt
        if ($LASTEXITCODE) {throw 'Falta el certificado de la demo'}
        $path = Join-Path $env:LOCALAPPDATA 'DriveFlow/approved.crt'
        $cert | Set-Content -Encoding ascii $path
        $body = curl.exe --fail --silent --show-error --max-time 10 --ssl-no-revoke --cacert $path https://127.0.0.1:18446/actuator/health
        if ($LASTEXITCODE -or ($body | ConvertFrom-Json).status -ne 'UP') { throw 'No se pudo verificar la salud TLS' }
        Write-Output 'UP https://127.0.0.1:18446/acceso'
    } else {
        $mode=@{estado='status';iniciar='start';detener='stop'}[$Accion]
        wsl.exe -d DriveFlow-CI -u runner -- bash infra/local-demo.sh $mode
        if ($LASTEXITCODE) { throw 'Consultar infra/driveflow-ci/README.md' }
    }
} finally { Pop-Location }
