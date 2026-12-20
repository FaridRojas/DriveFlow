# Only the disposable child and its descendants receive these limits.
param([switch]$Child)
$ErrorActionPreference='Stop'
if (!$Child) {
    & (Get-Process -Id $PID).Path -NoProfile -NonInteractive -File $PSCommandPath -Child
    if ($LASTEXITCODE) {throw 'Fallo en carga limitada'}
    return
}
. "$PSScriptRoot/local-env.ps1"
if (![Environment]::Is64BitProcess) {throw 'Se requiere PowerShell de 64 bits'}
if (Test-Path "$rt/cluster/postmaster.pid") {throw 'Ejecutar con el perfil historico detenido'}
Add-Type -Path "$PSScriptRoot/DriveFlowPerfJob.cs"
$DriveFlowPerfJob=[DriveFlowPerfJob]::Start()
[DriveFlowPerfJob]::CheckMember($DriveFlowPerfJob,$PID)
& "$pgBin/pg_ctl.exe" -w start -D "$rt/cluster" -l "$rt/postgres.log"
if ($LASTEXITCODE) {throw 'Arranque PostgreSQL'}
try {
    $server=[int](Get-Content "$rt/cluster/postmaster.pid" -First 1)
    [DriveFlowPerfJob]::CheckMember($DriveFlowPerfJob,$server)
    & "$PSScriptRoot/test-load.ps1"
} finally {
    & "$pgBin/pg_ctl.exe" -w -m fast stop -D "$rt/cluster"
}
