# Pasa el kit de certificacion de Microsoft a un paquete ya firmado y resume lo que dice.
param([string]$Paquete, [string]$Informe)
$kit = Get-Item "${env:ProgramFiles(x86)}\Windows Kits\10\App Certification Kit\appcert.exe" -ErrorAction SilentlyContinue
if (-not $kit) { 'FALLA este equipo no trae el kit de certificacion'; exit 1 }
"kit $($kit.VersionInfo.ProductVersion)"
$Paquete = (Resolve-Path $Paquete).Path
$Informe = [IO.Path]::GetFullPath([IO.Path]::Combine($PWD.Path, $Informe))
if (Test-Path $Informe) { Remove-Item $Informe }
& $kit.FullName reset | Out-Host
& $kit.FullName test -appxpackagepath $Paquete -reportoutputpath $Informe | Out-Host
"appcert acaba con $LASTEXITCODE"
if (-not (Test-Path $Informe)) { 'FALLA no hay informe'; exit 1 }
[xml]$x = Get-Content $Informe -Encoding UTF8
"RESULTADO DEL KIT: $($x.REPORT.OVERALL_RESULT)"
foreach ($t in $x.SelectNodes('//TEST')) {
  $r = "$($t.RESULT.InnerText)".Trim()
  "  $r  $($t.NAME) $(if ($t.OPTIONAL) { "(opcional: $($t.OPTIONAL))" })"
  if ($r -ne 'PASS') { $t.SelectNodes('.//MESSAGE') | Select-Object -First 12 | ForEach-Object { "       $($_.TEXT)" } }
}
if ($x.REPORT.OVERALL_RESULT -eq 'FAIL') { exit 1 }
exit 0
