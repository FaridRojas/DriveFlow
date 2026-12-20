param([switch]$Rebuild)
. "$PSScriptRoot/init-db.ps1"
Push-Location "$PSScriptRoot/.."
try {
    if ($Rebuild -or !(Test-Path backend/build/libs/driveflow-0.1.0.jar)) {
        Push-Location frontend
        try {
            node $npmCli ci --no-audit --no-fund
            if ($LASTEXITCODE) { throw 'npm ci' }
            node $npmCli run build
            if ($LASTEXITCODE) { throw 'Angular' }
        } finally { Pop-Location }
        Push-Location backend
        try { ./gradlew.bat bootJar; if ($LASTEXITCODE) { throw 'Gradle' } } finally { Pop-Location }
    }
    $env:SERVER_SSL_KEY_STORE_PASSWORD=$env:DF_PASSWORD
    if (!(Test-Path "$rt\demo.p12")) {
        keytool -genkeypair -alias driveflow -storetype PKCS12 -keystore "$rt\demo.p12" -storepass:env SERVER_SSL_KEY_STORE_PASSWORD -keyalg RSA -keysize 3072 -validity 365 -dname "CN=localhost" -ext "SAN=dns:localhost,ip:127.0.0.1"
        if ($LASTEXITCODE) { throw 'keytool' }
    }
    keytool -exportcert -rfc -alias driveflow -keystore "$rt\demo.p12" -storepass:env SERVER_SSL_KEY_STORE_PASSWORD -file "$rt\demo.crt"
    if ($LASTEXITCODE) { throw 'keytool export' }
    $env:SERVER_SSL_KEY_STORE="$rt\demo.p12"
    $env:SERVER_SSL_KEY_STORE_TYPE='PKCS12'
    $env:SPRING_PROFILES_ACTIVE='demo'
    $env:SPRING_FLYWAY_USER=$env:DF_USER
    $env:SPRING_FLYWAY_PASSWORD=$env:DF_PASSWORD
    $env:DF_USER='df_app'
    $env:DF_PASSWORD=$env:DF_RUNTIME_PASSWORD
    $jar=(Resolve-Path backend/build/libs/driveflow-0.1.0.jar).Path
    if(Test-Path "$rt\app.pid"){
        $running=Get-CimInstance Win32_Process -Filter "ProcessId=$(Get-Content "$rt\app.pid")"
        if($running -and $running.CommandLine.Contains($jar)){Write-Host 'DriveFlow ya está iniciado';return}
    }
    $proc=Start-Process "$env:JAVA_HOME\bin\java.exe" -ArgumentList @('-Xmx512m','-jar',('"'+$jar+'"')) -WindowStyle Hidden -RedirectStandardOutput "$rt\app.log" -RedirectStandardError "$rt\app.err" -PassThru
    $proc.Id | Set-Content "$rt\app.pid"
    for($n=0;$n -lt 90;$n++){
        if ($proc.HasExited){throw "Arranque fallido. Consultar $rt\app.log"}
        $health=curl.exe -s --ssl-no-revoke --cacert "$rt\demo.crt" --max-time 2 https://localhost:18443/actuator/health
        if ($health -like '*"UP"*'){Write-Host 'https://localhost:18443'; return}
        Start-Sleep 1
    }
    throw 'Tiempo de arranque agotado'
} finally { Pop-Location }

