$ErrorActionPreference = 'Stop'
$rt = Join-Path $env:LOCALAPPDATA 'DriveFlow'
$legacyTools = Join-Path $env:TEMP 'df-plan-validacion-d6bf67'
$nodeBin = if ($env:DF_NODE_BIN) { $env:DF_NODE_BIN } else { "$rt\node-v24.18.1-win-x64" }
$pgBin = if ($env:DF_PG_BIN) { $env:DF_PG_BIN } else { "$rt\pgsql\bin" }
$npmCli = if ($env:DF_NPM_CLI) { $env:DF_NPM_CLI } else { "$rt\npmbin\node_modules\npm\bin\npm-cli.js" }
$env:PATH = "$nodeBin;$pgBin;$env:PATH"
$env:GRADLE_USER_HOME = "$rt\gradle-cache"
$env:NG_CLI_ANALYTICS = 'false'
$jdk = Get-ChildItem $rt -Directory -Filter 'jdk-21.0.12+8' | Select-Object -First 1
if ($jdk) { $env:JAVA_HOME=$jdk.FullName; $env:PATH="$env:JAVA_HOME\bin;$env:PATH" }
$env:DF_JDBC='jdbc:postgresql://127.0.0.1:55439/driveflow'
$env:DF_USER='driveflow'
if (Test-Path "$rt\db-password") { $env:DF_PASSWORD=[IO.File]::ReadAllText("$rt\db-password").Trim() }
if (Test-Path "$rt\demo-password") { $env:DF_DEMO_PASSWORD=[IO.File]::ReadAllText("$rt\demo-password").Trim() }

