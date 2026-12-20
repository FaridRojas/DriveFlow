. "$PSScriptRoot/local-env.ps1"
$env:PGHOST='127.0.0.1'
$env:PGPORT='55439'
$env:PGUSER='driveflow'
$env:PGPASSWORD=$env:DF_PASSWORD
$name='df_load_'+[guid]::NewGuid().ToString('N').Substring(0,10)
createdb $name
if($LASTEXITCODE){throw 'createdb'}
$env:DF_JDBC="jdbc:postgresql://127.0.0.1:55439/$name"
$env:DF_PORT='18444'
$env:SPRING_PROFILES_ACTIVE='demo'
$env:SERVER_SSL_KEY_STORE="$rt/demo.p12"
$env:SERVER_SSL_KEY_STORE_PASSWORD=$env:DF_PASSWORD
$env:DF_ORIGIN="https://localhost:18444"
$env:NODE_EXTRA_CA_CERTS="$rt/demo.crt"
$jar=(Resolve-Path "$PSScriptRoot/../backend/build/libs/driveflow-0.1.0.jar").Path
$process=Start-Process "$env:JAVA_HOME/bin/java.exe" -ArgumentList @('-Xmx384m','-XX:ActiveProcessorCount=4','-jar',('"'+$jar+'"')) -WindowStyle Hidden -RedirectStandardOutput "$rt/$name.log" -RedirectStandardError "$rt/$name.err" -PassThru
try {
    $process.ProcessorAffinity=[IntPtr]15
    if ($null -ne $DriveFlowPerfJob) { [DriveFlowPerfJob]::CheckMember($DriveFlowPerfJob,$process.Id) }
    Write-Output "Base de ensayo $name"
    for($i=0;$i -lt 100;$i++){
        if($process.HasExited){throw 'Arranque de carga fallido'}
        $health=curl.exe -sf --cacert "$rt/demo.crt" "$env:DF_ORIGIN/actuator/health"
        if($health -like '*UP*'){break}
        Start-Sleep 1
    }
    for($i=0;$i -lt 45;$i++){if((psql -XAt -d $name -c 'select count(*) from student') -eq '21'){break};Start-Sleep 1}
    psql -X -v ON_ERROR_STOP=1 -d $name -f "$PSScriptRoot/load-fixture.sql"
    if($LASTEXITCODE){throw 'fixture'}
    node "$PSScriptRoot/load.mjs" | Tee-Object -FilePath "$rt/$name.results.json"
    if($LASTEXITCODE){throw 'Fallos en carga'}
} finally { if(!$process.HasExited){$process.Kill();$process.WaitForExit()} }

