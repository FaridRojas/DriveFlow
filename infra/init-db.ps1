. "$PSScriptRoot/local-env.ps1"
New-Item -Force -Type Directory $rt | Out-Null
foreach ($name in 'db-password','demo-password','app-password') {
    if (!(Test-Path "$rt\$name")) {
        $bytes = New-Object byte[] 36
        [Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($bytes)
        [IO.File]::WriteAllText("$rt\$name",[Convert]::ToBase64String($bytes))
    }
}
. "$PSScriptRoot/local-env.ps1"
$cluster = "$rt\cluster"
if (!(Test-Path "$cluster\PG_VERSION")) {
    & "$pgBin\initdb.exe" -D $cluster -U driveflow --auth=scram-sha-256 --encoding=UTF8 --locale=C "--pwfile=$rt\db-password"
    if ($LASTEXITCODE) { throw 'initdb' }
    Add-Content "$cluster\postgresql.conf" "listen_addresses='127.0.0.1'`nport=55439`nlog_statement='none'"
}
& "$pgBin\pg_ctl.exe" status -D $cluster *> $null
if ($LASTEXITCODE) {
    & "$pgBin\pg_ctl.exe" -w start -D $cluster -l "$rt\postgres.log"
    if ($LASTEXITCODE) { throw 'pg_ctl' }
}
$env:PGPASSWORD=$env:DF_PASSWORD
$exists = & "$pgBin\psql.exe" -h 127.0.0.1 -p 55439 -U driveflow -d postgres -Atc "select 1 from pg_database where datname='driveflow'"
if ($LASTEXITCODE) { throw 'psql' }
if ($exists -ne '1') {
    & "$pgBin\createdb.exe" -h 127.0.0.1 -p 55439 -U driveflow driveflow
    if ($LASTEXITCODE) { throw 'createdb' }
}

$env:DF_RUNTIME_PASSWORD=[IO.File]::ReadAllText("$rt/app-password").Trim()
& "$pgBin/psql.exe" -X -v ON_ERROR_STOP=1 -h 127.0.0.1 -p 55439 -U driveflow -d driveflow -f "$PSScriptRoot/runtime-role.sql"
if($LASTEXITCODE){throw 'Preparación del rol de ejecución'}
