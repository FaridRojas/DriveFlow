. "$PSScriptRoot/local-env.ps1"
if(Test-Path "$rt\app.pid"){
    $existing=Get-CimInstance Win32_Process -Filter "ProcessId=$(Get-Content "$rt\app.pid")"
    $expected=(Resolve-Path "$PSScriptRoot/../backend/build/libs/driveflow-0.1.0.jar").Path
    if($existing -and $existing.CommandLine.Contains($expected)){Stop-Process -Id $existing.ProcessId}
}
& "$pgBin\pg_ctl.exe" -D "$rt\cluster" -m fast -w stop
