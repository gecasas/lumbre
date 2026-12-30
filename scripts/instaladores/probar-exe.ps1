# En un Windows de usar y tirar: actualiza la version anterior con datos inventados, como lo hara una persona, y comprueba
# que no falta ni cambia nada. Prueba una migracion que falla, desinstala y estrena la nueva desde cero.
param([string]$Anterior, [string]$Nueva, [string]$Version, [string]$Capturas, [string]$Vieja, [switch]$SinWebView)
$ErrorActionPreference = 'Stop'
if ($env:GITHUB_ACTIONS -ne 'true') { throw 'Solo en GitHub Actions: instala y quita programas.' }
$env:VERSION = $Version; $env:VIEJA = $Vieja; $env:SISTEMA = 'en'
$programa = "$env:LOCALAPPDATA\Lumbre\lumbre.exe"
$datos = "$env:LOCALAPPDATA\io.github.gecasas.lumbre"
$menu = "$env:APPDATA\Microsoft\Windows\Start Menu\Programs\Lumbre.lnk"
$ficha = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall\Lumbre'
$malas = 0
function Bien($que, $si, $detalle = '') { if ($si) { "bien  $que $detalle" } else { "FALLA $que $detalle"; $script:malas++ } }
function Instalar($exe) { $p = Start-Process $exe '/S' -Wait -PassThru; if ($p.ExitCode) { throw "El instalador acaba con $($p.ExitCode)" } }
function Quitar($como) { Start-Process "$env:LOCALAPPDATA\Lumbre\uninstall.exe" $como -Wait; for ($i = 0; $i -lt 60 -and (Test-Path $programa); $i++) { Start-Sleep -Milliseconds 500 } }
function Probar($fase) {
  node --no-warnings "$PSScriptRoot\probar.mjs" $fase $Capturas
  if (-not $LASTEXITCODE) { return }
  $script:malas++
  # Por que ha fallado, y la mesa limpia para lo siguiente.
  Pantalla "escritorio-$fase"
  Get-Process lumbre -ErrorAction SilentlyContinue | Format-Table Id, Responding, MainWindowTitle | Out-String
  Get-CimInstance Win32_Process -Filter "Name='msedgewebview2.exe'" | ForEach-Object { $c = "$($_.CommandLine)"; $c.Substring(0, [Math]::Min(700, $c.Length)) } | Select-Object -First 1
  Get-Process lumbre -ErrorAction SilentlyContinue | Stop-Process -Force
  Start-Sleep 2
}
function VersionWebView { foreach ($r in 'HKLM:\SOFTWARE\WOW6432Node', 'HKCU:\Software') { $v = (Get-ItemProperty "$r\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}" -ErrorAction SilentlyContinue).pv; if ($v) { return $v } } }
New-Item -ItemType Directory -Force $Capturas | Out-Null
(Get-CimInstance Win32_OperatingSystem).Caption

# La otra forma de abrir el canal de pruebas de WebView2, por si no hace caso de la variable.
foreach ($r in 'HKLM:', 'HKCU:') { $k = "$r\Software\Policies\Microsoft\Edge\WebView2\AdditionalBrowserArguments"; New-Item $k -Force | Out-Null; Set-ItemProperty $k 'lumbre.exe' '--remote-debugging-port=9222' }

if ($SinWebView) {
  Get-ChildItem "${env:ProgramFiles(x86)}\Microsoft\EdgeWebView\Application\*\Installer\setup.exe" | ForEach-Object { Start-Process $_ '--uninstall --msedgewebview --system-level --force-uninstall --verbose-logging' -Wait }
  Bien 'sin WebView2 para empezar' (-not (VersionWebView))
}

# El instalador con sus ventanas, como lo vera una persona.
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
function Pantalla($nombre) {
  $b = [Windows.Forms.Screen]::PrimaryScreen.Bounds; $i = New-Object Drawing.Bitmap $b.Width, $b.Height
  [Drawing.Graphics]::FromImage($i).CopyFromScreen(0, 0, 0, 0, $b.Size); $i.Save("$Capturas\$nombre.png")
}
$raton = Add-Type -PassThru -Name R -MemberDefinition '[DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);'
function Tecla($p, $que) { $p.Refresh(); $raton::SetForegroundWindow($p.MainWindowHandle) | Out-Null; Start-Sleep 1; [Windows.Forms.SendKeys]::SendWait($que) }
function Accesos { @(Get-ChildItem "$env:APPDATA\Microsoft\Windows\Start Menu", "$env:USERPROFILE\Desktop", "$env:PUBLIC\Desktop", "$env:ProgramData\Microsoft\Windows\Start Menu" -Recurse -Filter '*umbre*.lnk' -ErrorAction SilentlyContinue | Select-Object -ExpandProperty FullName) }

Instalar $Anterior
Bien 'instala el programa en la carpeta del usuario' (Test-Path $programa)
Bien 'acceso en el menu Inicio' (Test-Path $menu)
Bien 'sale en Aplicaciones instaladas' (Test-Path $ficha) "$((Get-ItemProperty $ficha).DisplayName) $((Get-ItemProperty $ficha).DisplayVersion), de $((Get-ItemProperty $ficha).Publisher)"
Bien 'WebView2' (VersionWebView) "$(VersionWebView)"
$accesos = Accesos
Probar vieja
$antigua = "$env:TEMP\antigua"; Copy-Item $datos $antigua -Recurse

# La nueva encima, con sus ventanas y con Lumbre abierta.
$abierta = Start-Process node "--no-warnings `"$PSScriptRoot\probar.mjs`" abierta `"$Capturas`"" -PassThru -NoNewWindow
$null = $abierta.Handle # Sin esto, PowerShell no sabe despues como ha acabado.
for ($i = 0; $i -lt 60 -and -not (Test-Path "$Capturas\abierta.txt"); $i++) { Start-Sleep 1 }
$p = Start-Process $Nueva -PassThru
Start-Sleep 4; Tecla $p ''; Pantalla 'actualizar-0'
# El idioma: viene puesto el del sistema, ingles, y se cambia a espanol.
[Windows.Forms.SendKeys]::SendWait('{DOWN}'); Start-Sleep 1; [Windows.Forms.SendKeys]::SendWait('{ENTER}'); Start-Sleep 3
Tecla $p ''; Pantalla 'actualizar-1'
Tecla $p '{ENTER}'; Start-Sleep 3; Pantalla 'actualizar-2-abierta'
Bien 'antes de cerrar Lumbre, pregunta' (-not $abierta.HasExited -and (Get-Process lumbre -ErrorAction SilentlyContinue))
[Windows.Forms.SendKeys]::SendWait('{ENTER}')
for ($i = 0; $i -lt 60 -and (Get-ItemProperty $ficha).DisplayVersion -ne $Version; $i++) { Start-Sleep 1 }
Start-Sleep 3; Pantalla 'actualizar-3'
Tecla $p '{ENTER}'; Start-Sleep 2; Pantalla 'actualizar-4'
# Sin abrirla al terminar: lo hace la prueba.
[Windows.Forms.SendKeys]::SendWait(' '); Start-Sleep 1; [Windows.Forms.SendKeys]::SendWait('{ENTER}'); Start-Sleep 3
Bien 'el instalador termina' $p.HasExited
if (-not $p.HasExited) { Pantalla 'actualizar-5'; Stop-Process $p }
Bien 'la que estaba abierta se cierra' ($abierta.WaitForExit(30000) -and $abierta.ExitCode -eq 0)
foreach ($a in 'LICENSE.txt', 'THIRD-PARTY-LICENSES.txt') { Bien "lleva $a" (Test-Path "$env:LOCALAPPDATA\Lumbre\$a") }
Bien 'version nueva' ((Get-ItemProperty $ficha).DisplayVersion -eq $Version)
Bien 'los mismos accesos directos que antes' (((Accesos) -join '|') -eq ($accesos -join '|')) ((Accesos) -join ', ')
Bien 'una sola vez en Aplicaciones instaladas' (@(Get-ChildItem 'HKCU:\Software\Microsoft\Windows\CurrentVersion\Uninstall' | Where-Object { $_.GetValue('DisplayName') -eq 'Lumbre' }).Count -eq 1)
Get-Process lumbre -ErrorAction SilentlyContinue | Stop-Process -Force
Probar actualizada
Probar otra-vez
Probar ventanas

# La base de antes con una tabla que estorba a la migracion: tiene que avisar y no tocarla.
node --no-warnings -e "new (require('node:sqlite').DatabaseSync)(process.argv[1]).exec('CREATE TABLE lista (x)')" "$antigua\lumbre.db"
Copy-Item "$antigua\lumbre.db" "$antigua\original.db"
$env:LUMBRE_DATOS = $antigua; Probar sin-migrar; Remove-Item Env:LUMBRE_DATOS

$permisos = (icacls $datos | Out-String); $permisos
Bien 'los demas usuarios no pueden leer los datos' ($permisos -notmatch 'Everyone|BUILTIN\\Users|Authenticated Users')
$antes = (Get-FileHash "$datos\lumbre.db").Hash
Quitar '/S'
Bien 'desinstalar quita el programa y sus accesos' (-not (Test-Path $programa) -and -not (Test-Path $menu) -and -not (Test-Path $ficha))
Bien 'y deja los datos' ((Get-FileHash "$datos\lumbre.db").Hash -eq $antes)
Instalar $Nueva
Probar otra-vez
Quitar '/S /DELETEAPPDATA'
Bien 'los borra solo si se pide' (-not (Test-Path $datos))

# Desde cero, con sus ventanas, en cada idioma. El sistema esta en ingles, que es el que viene puesto.
foreach ($idioma in 'es', 'en') {
  $env:IDIOMA = $idioma
  if ($idioma -eq 'en') { Quitar '/S /DELETEAPPDATA'; Bien 'otra vez sin nada' (-not (Test-Path $datos) -and -not (Test-Path $programa)) }
  $p = Start-Process $Nueva -PassThru
  Start-Sleep 4
  Tecla $p ''; if ($idioma -eq 'es') { [Windows.Forms.SendKeys]::SendWait('{DOWN}'); Start-Sleep 1 }
  Pantalla "instalador-$idioma-0"
  [Windows.Forms.SendKeys]::SendWait('{ENTER}'); Start-Sleep 3
  foreach ($n in 1..4) {
    Tecla $p ''; Pantalla "instalador-$idioma-$n"
    if ($n -eq 4) { break }
    [Windows.Forms.SendKeys]::SendWait('{ENTER}')
    if ($n -eq 2) { for ($i = 0; $i -lt 120 -and -not (Test-Path $menu); $i++) { Start-Sleep 1 }; Start-Sleep 3 } else { Start-Sleep 2 }
  }
  Stop-Process $p -ErrorAction SilentlyContinue
  Bien "desde cero se instala ($idioma)" ((Test-Path $programa) -and (Test-Path $menu))
  Bien 'el instalador recuerda el idioma' ("$((Get-ItemProperty 'HKCU:\Software\Lumbre\Lumbre' -ErrorAction SilentlyContinue).'Installer Language')" -eq @{ es = '1034'; en = '1033' }[$idioma])
  Probar primera
  Probar segunda
}

# Listas, enlaces, calendario inventado, Administrador de credenciales y segunda carpeta, en una carpeta de datos aparte.
$env:IDIOMA = 'es'; $env:LUMBRE_DATOS = "$env:TEMP\novedades"
Probar novedades
Probar novedades-despues
Remove-Item Env:LUMBRE_DATOS

# Con un usuario que no es administrador.
$clave = "Aa1!$([guid]::NewGuid())".Substring(0, 24)
$secreta = ConvertTo-SecureString $clave -AsPlainText -Force
New-LocalUser normal -Password $secreta | Out-Null
Add-LocalGroupMember -SID S-1-5-32-545 -Member normal -ErrorAction SilentlyContinue
$sitio = "$env:PUBLIC\lumbre-instalador.exe"; Copy-Item $Nueva $sitio
# Hereda las variables de este usuario, que apuntan a carpetas que no puede usar.
$suya = "$env:PUBLIC\temporal"; New-Item -ItemType Directory -Force $suya | Out-Null
icacls $suya /grant 'normal:(OI)(CI)F' | Out-Null
$env:TEMP = $suya; $env:TMP = $suya; $env:USERNAME = 'normal'; $env:USERPROFILE = 'C:\Users\normal'
$env:LOCALAPPDATA = 'C:\Users\normal\AppData\Local'; $env:APPDATA = 'C:\Users\normal\AppData\Roaming'
$p = Start-Process $sitio '/S' -Credential (New-Object PSCredential 'normal', $secreta) -LoadUserProfile -WorkingDirectory $env:PUBLIC -PassThru -Wait
Bien 'se instala sin ser administrador' ((Get-ChildItem C:\Users\normal*\AppData\Local\Lumbre\lumbre.exe -Force -ErrorAction SilentlyContinue).Count -eq 1) "(acaba con $($p.ExitCode))"
Get-ChildItem C:\Users\normal, $suya -Recurse -Force -ErrorAction SilentlyContinue | Where-Object FullName -Match 'lumbre' | Select-Object -ExpandProperty FullName

if ($malas) { throw "$malas fallos" }
'Todo bien.'
