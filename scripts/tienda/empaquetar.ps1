# Hace el paquete para la Microsoft Store con winapp CLI. Sin -Cert va sin firmar, que es como lo pide la tienda: lo firma
# Microsoft. Para probarlo se firma con un certificado de usar y tirar, hecho en la propia maquina.
#   empaquetar.ps1 -Exe src-tauri\target\release\lumbre.exe -Version 1.0.0 -Salida Lumbre.msix
param([string]$Exe, [string]$Version, [string]$Salida, [string]$Cert = '', [string]$Clave = '', [scriptblock]$Retocar)
$ErrorActionPreference = 'Stop'
$raiz = (Resolve-Path "$PSScriptRoot\..\..").Path
$dentro = Join-Path ([IO.Path]::GetTempPath()) 'lumbre-msix'
if (Test-Path $dentro) { Remove-Item $dentro -Recurse -Force }
New-Item -ItemType Directory $dentro | Out-Null
Copy-Item $Exe "$dentro\lumbre.exe"
Copy-Item "$raiz\LICENSE" "$dentro\LICENSE.txt"
Copy-Item "$raiz\src-tauri\licencias\TERCEROS.txt" "$dentro\THIRD-PARTY-LICENSES.txt"
Copy-Item "$raiz\src-tauri\tienda\Assets", "$raiz\src-tauri\tienda\Strings" $dentro -Recurse
# El cuarto numero es de la tienda y tiene que ser 0.
$manifiesto = [IO.File]::ReadAllText("$raiz\src-tauri\tienda\Package.appxmanifest")
$manifiesto = $manifiesto -replace '(<Identity [^>]*Version=")[^"]*"', "`${1}$Version.0`""
[IO.File]::WriteAllText("$dentro\Package.appxmanifest", $manifiesto)
if ($Retocar) { & $Retocar $dentro }
if (Test-Path $Salida) { Remove-Item $Salida }
if ($Cert) { winapp pack $dentro --output $Salida --cert $Cert --cert-password $Clave }
else { winapp pack $dentro --output $Salida --no-sign }
if ($LASTEXITCODE -or -not (Test-Path $Salida)) { throw "winapp pack acaba con $LASTEXITCODE" }
Remove-Item $dentro -Recurse -Force
