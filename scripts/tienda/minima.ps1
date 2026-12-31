# Lo primero de la version de la tienda: con un paquete minimo, comprueba que C:\Users\<usuario>\Lumbre no se redirige, que
# sobrevive a actualizar, restablecer y desinstalar, y que se reutiliza al volver a instalar. Dentro van una sonda y la 1.0.0.
param([string]$Exe, [string]$Capturas)
$ErrorActionPreference = 'Stop'
if ($env:GITHUB_ACTIONS -ne 'true') { throw 'Solo en GitHub Actions: instala y quita programas.' }
$ProgressPreference = 'SilentlyContinue'
$script:malas = 0
function Bien($que, $si, $detalle = '') { if ($si) { "bien  $que $detalle" } else { "FALLA $que $detalle"; $script:malas++ } }
function Parte($nombre, [scriptblock]$que) { "== $nombre"; try { & $que } catch { "FALLA $nombre se corta: $_ $($_.InvocationInfo.PositionMessage)"; $script:malas++ } }
function Hash($a) { (Get-FileHash $a).Hash }
$sistema = Get-CimInstance Win32_OperatingSystem; "$($sistema.Caption) $($sistema.Version), $env:PROCESSOR_ARCHITECTURE"
New-Item -ItemType Directory -Force $Capturas, C:\sonda | Out-Null
$casa = $env:USERPROFILE; $nueva = "$casa\Lumbre"; $vieja = "$env:LOCALAPPDATA\io.github.gecasas.lumbre"
$alias = "$env:LOCALAPPDATA\Microsoft\WindowsApps\lumbre-sonda.exe"

# --- El paquete: el manifiesto de verdad, con la sonda como segunda app y un nombre para lanzar cada una desde fuera.
& "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /platform:x64 /out:C:\sonda\sonda.exe "$PSScriptRoot\sonda.cs"
if ($LASTEXITCODE) { throw 'La sonda no compila' }
$clave = [guid]::NewGuid().ToString(); $cert = 'C:\sonda\prueba.pfx'
winapp cert generate --publisher 'CN=63C55E4C-5ED3-4AFD-896A-3B642DA4BA1B' --output $cert --password $clave --install
$retocar = {
  param($dentro)
  Copy-Item C:\sonda\sonda.exe $dentro
  $m = [IO.File]::ReadAllText("$dentro\Package.appxmanifest")
  $m = $m -replace '<Package\s', "<Package xmlns:uap3=`"http://schemas.microsoft.com/appx/manifest/uap/windows10/3`" xmlns:desktop=`"http://schemas.microsoft.com/appx/manifest/desktop/windows10`" "
  $m = $m -replace 'IgnorableNamespaces="uap rescap"', 'IgnorableNamespaces="uap uap3 desktop rescap"'
  function Ext($exe, $nombre) { "<Extensions><uap3:Extension Category=`"windows.appExecutionAlias`" Executable=`"$exe`" EntryPoint=`"Windows.FullTrustApplication`"><uap3:AppExecutionAlias><desktop:ExecutionAlias Alias=`"$nombre`" /></uap3:AppExecutionAlias></uap3:Extension></Extensions>" }
  $una = [regex]::Match($m, '(?s)<Application .*?</Application>').Value
  $lumbre = $una -replace '</Application>', "$(Ext 'lumbre.exe' 'lumbre-prueba.exe')</Application>"
  $sonda = $una -replace 'Id="Lumbre"', 'Id="Sonda"' -replace 'Executable="lumbre.exe"', 'Executable="sonda.exe"' -replace '</Application>', "$(Ext 'sonda.exe' 'lumbre-sonda.exe')</Application>"
  [IO.File]::WriteAllText("$dentro\Package.appxmanifest", $m.Replace($una, "$lumbre$sonda"))
}
foreach ($v in '1.0.0', '1.0.1') { & "$PSScriptRoot\empaquetar.ps1" -Exe $Exe -Version $v -Salida "C:\sonda\minima-$v.msix" -Cert $cert -Clave $clave -Retocar $retocar }
& "$PSScriptRoot\empaquetar.ps1" -Exe $Exe -Version '1.0.0' -Salida 'C:\sonda\sin-firmar.msix'
Parte 'que lleva el paquete' {
  7z l C:\sonda\sin-firmar.msix | Select-String -NotMatch 'Assets'
  7z x -y -oC:\sonda\abierto C:\sonda\sin-firmar.msix | Out-Null
  Get-Content C:\sonda\abierto\AppxManifest.xml
  Bien 'sin firmar no lleva firma' (-not (Test-Path C:\sonda\abierto\AppxSignature.p7x))
}

function Sonda {
  Remove-Item C:\sonda\salida.txt -ErrorAction SilentlyContinue
  $a = ($args | ForEach-Object { "`"$_`"" }) -join ' '
  Start-Process $env:ComSpec "/c `"`"$alias`" $a`"" -NoNewWindow
  for ($i = 0; $i -lt 60 -and -not (Test-Path C:\sonda\salida.txt); $i++) { Start-Sleep -Milliseconds 250 }
  if (Test-Path C:\sonda\salida.txt) { Start-Sleep -Milliseconds 100; [IO.File]::ReadAllText('C:\sonda\salida.txt') } else { 'NO CONTESTA' }
}
function Instalar($v) { Add-AppxPackage "C:\sonda\minima-$v.msix"; $script:p = Get-AppxPackage gecasas.Lumbre; "instalada $($p.PackageFullName) en $($p.InstallLocation)" }

# Lo de una 1.0.0 instalada con el .exe, de mentira.
New-Item -ItemType Directory -Force $vieja | Out-Null
foreach ($a in 'lumbre.db', 'lumbre.lock', 'otro.txt') { [IO.File]::WriteAllText("$vieja\$a", 'original') }
$antes = Hash "$vieja\lumbre.db"; $fecha = (Get-Item "$vieja\lumbre.db").LastWriteTimeUtc.Ticks

Parte 'instalar' { Instalar '1.0.0'; Bien 'es la familia de Partner Center' ($p.Publisher -eq 'CN=63C55E4C-5ED3-4AFD-896A-3B642DA4BA1B' -and $p.Name -eq 'gecasas.Lumbre') $p.PackageFamilyName }
$privada = "$env:LOCALAPPDATA\Packages\$($p.PackageFamilyName)"

Parte 'formas de lanzarla' {
  $env:SONDA_PROCESO = 'llega'; [Environment]::SetEnvironmentVariable('SONDA_USUARIO', 'llega', 'User')
  "alias:      $(Sonda quien)"
  Remove-Item C:\sonda\salida.txt -ErrorAction SilentlyContinue
  try { Invoke-CommandInDesktopPackage -PackageFamilyName $p.PackageFamilyName -AppId Sonda -Command "$($p.InstallLocation)\sonda.exe" -Args 'quien'; Start-Sleep 4; "invoke:     $([IO.File]::ReadAllText('C:\sonda\salida.txt'))" } catch { "invoke:     $_" }
  Remove-Item C:\sonda\salida.txt -ErrorAction SilentlyContinue
  try { Start-Process "shell:AppsFolder\$($p.PackageFamilyName)!Sonda"; Start-Sleep 5; "menu Inicio: $([IO.File]::ReadAllText('C:\sonda\salida.txt'))" } catch { "menu Inicio: $_" }
  Bien 'la sonda corre dentro del paquete' ((Sonda quien) -like 'paquete=gecasas.Lumbre_*')
}

Parte 'la carpeta nueva no se redirige' {
  Bien 'escribe' ((Sonda escribir "$nueva\copias\a.txt" 'hola') -eq 'bien')
  Bien 'se ve desde fuera, en su sitio' ((Test-Path "$nueva\copias\a.txt") -and [IO.File]::ReadAllText("$nueva\copias\a.txt") -eq 'hola')
  Bien 'y no hay otra dentro del paquete' (-not (Get-ChildItem $privada -Recurse -Force -Filter a.txt -ErrorAction SilentlyContinue))
  Bien 'cambia de nombre, como al asentar una base' ((Sonda mover "$nueva\copias\a.txt" "$nueva\copias\b.txt") -eq 'bien' -and (Test-Path "$nueva\copias\b.txt") -and -not (Test-Path "$nueva\copias\a.txt"))
  [IO.File]::AppendAllText("$nueva\copias\b.txt", ', y de fuera')
  Bien 'lo escrito desde fuera se ve dentro' ((Sonda leer "$nueva\copias\b.txt") -eq 'hola, y de fuera')
  icacls $nueva
  Bien 'Documentos tampoco se redirige' ((Sonda escribir "$([Environment]::GetFolderPath('MyDocuments'))\Lumbre\exportado.txt" 'x') -eq 'bien' -and (Test-Path "$([Environment]::GetFolderPath('MyDocuments'))\Lumbre\exportado.txt"))
}

Parte 'los datos de la otra version' {
  Bien 'los ve y los copia' ((Sonda copiar "$vieja\lumbre.db" "$nueva\traida.db") -eq 'bien' -and (Hash "$nueva\traida.db") -eq $antes)
  Bien 'sin tocar el original' ((Hash "$vieja\lumbre.db") -eq $antes -and (Get-Item "$vieja\lumbre.db").LastWriteTimeUtc.Ticks -eq $fecha)
  Bien 'el cerrojo, libre' ((Sonda cerrojo "$vieja\lumbre.lock") -eq 'libre')
  $f = New-Object IO.FileStream "$vieja\lumbre.lock", 'Open', 'ReadWrite', 'ReadWrite'; $f.Lock(0, [long]::MaxValue)
  $r = Sonda cerrojo "$vieja\lumbre.lock"; $f.Close(); Bien 'si la otra esta abierta, se entera' ($r -eq 'ocupado') $r
  # Al reves: mientras copia, la otra no puede abrirse.
  Remove-Item C:\sonda\retenido.txt -ErrorAction SilentlyContinue
  Start-Process $env:ComSpec "/c `"`"$alias`" retener `"$vieja\lumbre.lock`" 5000`"" -NoNewWindow
  for ($i = 0; $i -lt 40 -and -not (Test-Path C:\sonda\retenido.txt); $i++) { Start-Sleep -Milliseconds 250 }
  $f = New-Object IO.FileStream "$vieja\lumbre.lock", 'Open', 'ReadWrite', 'ReadWrite'
  try { $f.Lock(0, [long]::MaxValue); $r = 'libre' } catch { $r = 'ocupado' }; $f.Close(); Bien 'y mientras copia, la otra no entra' ($r -eq 'ocupado') $r
  Start-Sleep 6
  "crear en AppData: $(Sonda escribir "$vieja\nuevo.txt" 'dentro'); en su sitio: $(Test-Path "$vieja\nuevo.txt")"
  "cambiar en AppData: $(Sonda anadir "$vieja\otro.txt" ' cambiado'); en su sitio: $([IO.File]::ReadAllText("$vieja\otro.txt"))"
  Get-ChildItem $privada -Recurse -Force -File -ErrorAction SilentlyContinue | Where-Object FullName -Match 'nuevo|otro' | ForEach-Object { "  privado: $($_.FullName)" }
}

Parte 'Administrador de credenciales' {
  "escribe: $(Sonda cred-escribir 'sonda-dentro')"
  "se ve desde fuera: $([bool](cmdkey /list | Select-String 'sonda-dentro'))"
  cmdkey /generic:sonda-fuera /user:prueba /pass:inventada | Out-Null
  "la de fuera se ve dentro: $(Sonda cred-leer 'sonda-fuera')"
}

$marca = Hash "$nueva\copias\b.txt"
function Sigue($cuando) { Bien "$cuando, los datos siguen iguales" ((Test-Path "$nueva\copias\b.txt") -and (Hash "$nueva\copias\b.txt") -eq $marca) }
Parte 'actualizar' { Instalar '1.0.1'; Bien 'es la 1.0.1' ($p.Version -eq '1.0.1.0'); Sigue 'al actualizar' }
Parte 'restablecer' {
  if (Get-Command Reset-AppxPackage -ErrorAction SilentlyContinue) { Get-AppxPackage gecasas.Lumbre | Reset-AppxPackage; Start-Sleep 3; Sigue 'al restablecer'; "lo privado: $(Sonda leer "$vieja\nuevo.txt")" } else { 'este Windows no trae la orden' }
}
Parte 'desinstalar' {
  Get-AppxPackage gecasas.Lumbre | Remove-AppxPackage; Start-Sleep 3
  Bien 'se quita' (-not (Get-AppxPackage gecasas.Lumbre))
  Sigue 'al desinstalar'
  Bien 'los de la otra version, tambien' ((Hash "$vieja\lumbre.db") -eq $antes)
  "la carpeta privada sigue: $(Test-Path $privada)"
  "la credencial sigue: $([bool](cmdkey /list | Select-String 'sonda-dentro'))"
}
Parte 'volver a instalar' { Instalar '1.0.0'; Bien 'encuentra lo de antes' ((Sonda leer "$nueva\copias\b.txt") -eq 'hola, y de fuera'); Bien 'y puede escribir encima' ((Sonda anadir "$nueva\copias\b.txt" '!') -eq 'bien' -and [IO.File]::ReadAllText("$nueva\copias\b.txt") -eq 'hola, y de fuera!') }

# La app de verdad, la 1.0.0 publicada, dentro del paquete y con la carpeta nueva.
foreach ($r in 'HKLM:', 'HKCU:') { $k = "$r\Software\Policies\Microsoft\Edge\WebView2\AdditionalBrowserArguments"; New-Item $k -Force | Out-Null; Set-ItemProperty $k 'lumbre.exe' '--remote-debugging-port=9222' }
Parte 'Lumbre en el paquete' {
  $env:LUMBRE_APP = "$env:LOCALAPPDATA\Microsoft\WindowsApps\lumbre-prueba.exe"; $env:LUMBRE_DATOS = "$nueva\app"
  node --no-warnings "$PSScriptRoot\minima.mjs" $Capturas | Out-Host
  Bien 'Lumbre funciona en el paquete' ($LASTEXITCODE -eq 0)
  Get-ChildItem "$nueva\app" -Recurse -ErrorAction SilentlyContinue | Select-Object -ExpandProperty FullName
  Get-Process lumbre -ErrorAction SilentlyContinue | Stop-Process -Force
  Remove-Item Env:LUMBRE_APP, Env:LUMBRE_DATOS
}
Parte 'kit de certificacion' { & "$PSScriptRoot\certificar.ps1" 'C:\sonda\minima-1.0.0.msix' "$Capturas\kit-minima.xml" }
Remove-Item $cert
if ($script:malas) { throw "$($script:malas) fallos" }
'Todo bien.'
