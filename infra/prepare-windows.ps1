$ErrorActionPreference='Stop'
$rt=Join-Path $env:LOCALAPPDATA 'DriveFlow'
New-Item -ItemType Directory -Force $rt |Out-Null
function Expand-Official($url,$name,$hash,$required){
    if(Test-Path (Join-Path $rt $required)){return}
    $file=Join-Path $rt $name
    curl.exe -fLsS --retry 2 $url -o $file
    if($LASTEXITCODE){throw "Descarga fallida: $name"}
    if($hash -and (Get-FileHash $file).Hash -ne $hash){throw "Hash incorrecto: $name"}
    tar -xf $file -C $rt
    if($LASTEXITCODE -or !(Test-Path (Join-Path $rt $required))){throw "Extracción fallida: $name"}
}
$name='node-v24.18.1-win-x64.zip'
$base='https://nodejs.org/dist/v24.18.1'
$line=(Invoke-RestMethod "$base/SHASUMS256.txt").Split("`n") | Where-Object { $_.Trim().EndsWith("  $name") }
if(!$line){throw 'No se encontró la suma oficial de Node'}
Expand-Official "$base/$name" $name $line.Split(' ')[0] 'node-v24.18.1-win-x64/node.exe'
if(!(Test-Path "$rt/npmbin/node_modules/npm/bin/npm-cli.js")){
    $env:PATH="$rt/node-v24.18.1-win-x64;$env:PATH"
    & "$rt/node-v24.18.1-win-x64/npm.cmd" install --prefix "$rt/npmbin" --no-audit --no-fund --ignore-scripts npm@11.19.0
    if($LASTEXITCODE){throw 'npm'}
}
if(!(Test-Path "$rt/jdk-21.0.12+8/bin/java.exe")){
    $v=Invoke-RestMethod 'https://api.github.com/repos/adoptium/temurin21-binaries/releases/tags/jdk-21.0.12%2B8'
    $asset=$v.assets|Where-Object name -eq 'OpenJDK21U-jdk_x64_windows_hotspot_21.0.12_8.zip'
    $checksum=Invoke-RestMethod ($asset.browser_download_url+'.sha256.txt')
    Expand-Official $asset.browser_download_url $asset.name $checksum.Split(' ')[0] 'jdk-21.0.12+8/bin/java.exe'
}
Expand-Official 'https://get.enterprisedb.com/postgresql/postgresql-17.10-1-windows-x64-binaries.zip' 'postgres.zip' '' 'pgsql/bin/pg_dump.exe'
. "$PSScriptRoot/local-env.ps1"
java -version
node -v
node $npmCli -v
psql --version
