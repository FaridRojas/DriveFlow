. "$PSScriptRoot/local-env.ps1"
$env:PGHOST='127.0.0.1'
$env:PGPORT='55439'
$env:PGUSER='driveflow'
$env:PGPASSWORD=$env:DF_PASSWORD
$target='df_restore_'+[Guid]::NewGuid().ToString('N').Substring(0,12)
$backup="$rt\$target.dump"
$timer=[Diagnostics.Stopwatch]::StartNew()
& pg_dump --format=custom --file=$backup --dbname=driveflow
if($LASTEXITCODE){throw 'pg_dump'}
& createdb $target
if($LASTEXITCODE){throw 'createdb'}
& pg_restore --exit-on-error --single-transaction --dbname=$target $backup
if($LASTEXITCODE){throw 'pg_restore'}
$sql="select count(*) from app_user; select count(*) from booking; select kind,sum(completed),sum(reserved),sum(available) from v_enrollment_hours group by kind order by kind; select version,checksum,success from flyway_schema_history order by installed_rank;"
$source=& psql -XAqt -v ON_ERROR_STOP=1 -d driveflow -c $sql
if($LASTEXITCODE){throw 'source'}
$copy=& psql -XAqt -v ON_ERROR_STOP=1 -d $target -c $sql
if($LASTEXITCODE -or (Compare-Object $source $copy)){throw "Diferencias en $target"}
Write-Output "Restauración verificada en $target ($($timer.Elapsed.TotalSeconds) segundos)"
$copy
