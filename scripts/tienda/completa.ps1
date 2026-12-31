# En un Windows de usar y tirar, el paquete de la tienda tal como se sube, firmado aqui con un certificado de usar y tirar:
# junto a una version de la web con datos inventados, desde cero en los dos idiomas, al actualizar y al desinstalar.
#   completa.ps1 -Paquete Lumbre.msix -Exe lumbre.exe -Web instalador-de-la-web.exe -Vieja 1.0.0 -Capturas carpeta [-SinWebView] [-Despejar] [-Pendiente]
# Con -Pendiente, solo lo de los calendarios, el llavero y el aviso de WebView2, y sin hacer ningun otro paquete.
param([string]$Paquete, [string]$Exe, [string]$Web, [string]$Vieja, [string]$Version, [string]$Capturas, [switch]$SinWebView, [switch]$Despejar, [switch]$Pendiente)
$ErrorActionPreference = 'Stop'
if ($env:GITHUB_ACTIONS -ne 'true') { throw 'Solo en GitHub Actions: instala y quita programas.' }
$ProgressPreference = 'SilentlyContinue'
$script:malas = 0
function Bien($que, $si, $detalle = '') { if ($si) { "bien  $que $detalle" } else { "FALLA $que $detalle"; $script:malas++ } }
function Parte($nombre, [scriptblock]$que, [switch]$Visto) { if ($Pendiente -and $Visto) { return }; "== $nombre"; try { & $que } catch { "FALLA $nombre se corta: $_ $($_.InvocationInfo.PositionMessage)"; $script:malas++ } }
$so = Get-CimInstance Win32_OperatingSystem; "$($so.Caption) $($so.Version), $env:PROCESSOR_ARCHITECTURE, desde la $Vieja"
New-Item -ItemType Directory -Force $Capturas, C:\tienda | Out-Null
$nueva = "$env:USERPROFILE\Lumbre"; $web1 = "$env:LOCALAPPDATA\io.github.gecasas.lumbre"; $programa = "$env:LOCALAPPDATA\Lumbre\lumbre.exe"
$env:VIEJA = $Vieja; $env:VIEJOS = $web1; $env:NUEVOS = $nueva; $env:SEGUNDA = "$([Environment]::GetFolderPath('MyDocuments'))\segunda-lumbre"
# Fuera de AppData, que con un paquete va a otro sitio.
$pruebas = "$env:USERPROFILE\pruebas"
# Abierta desde el menu Inicio no la hereda, y las dos versiones pondrian horas distintas a sus copias.
Remove-Item Env:TZ -ErrorAction SilentlyContinue
$env:SISTEMA = 'en'; $env:VERSION = $Version; $env:TIENDA = '1'
$probar = Resolve-Path "$PSScriptRoot\..\instaladores\probar.mjs"

function Pantalla($nombre) {
  try {
    Add-Type -AssemblyName System.Windows.Forms, System.Drawing
    $b = [Windows.Forms.Screen]::PrimaryScreen.Bounds; $i = New-Object Drawing.Bitmap $b.Width, $b.Height
    [Drawing.Graphics]::FromImage($i).CopyFromScreen(0, 0, 0, 0, $b.Size); $i.Save("$Capturas\$nombre.png")
  } catch { "      sin captura: $_" }
}
# El canal de pruebas de WebView2. Con las dos Lumbres abiertas, solo lo puede usar una.
function Canal($puerto) { foreach ($r in 'HKLM:', 'HKCU:') { $k = "$r\Software\Policies\Microsoft\Edge\WebView2\AdditionalBrowserArguments"; New-Item $k -Force | Out-Null; Set-ItemProperty $k 'lumbre.exe' "--remote-debugging-port=$puerto" } }
function Fase($guion, $fase, $donde = $Capturas) {
  node --no-warnings $guion $fase $donde | Out-Host
  if ($LASTEXITCODE) {
    $script:malas++; Pantalla "escritorio-$fase"
    Get-Process lumbre -ErrorAction SilentlyContinue | Select-Object Id, Responding, MainWindowTitle, Path | Format-List | Out-String | Out-Host
    Get-Process lumbre -ErrorAction SilentlyContinue | Stop-Process -Force; Start-Sleep 2
  }
}
# Antes de cada ventana del sistema: lo que se quita puede volver.
function Despejado { if ($Despejar) { try { & "$PSScriptRoot\despejar.ps1" | Out-Host } catch { "      sin despejar: $_" } } }
# Con Edge ya abierto, el siguiente enlace no abre otro proceso, que es lo que se busca, y su ventana tapa lo demas.
function SinNavegador { Get-Process msedge -ErrorAction SilentlyContinue | Stop-Process -Force -ErrorAction SilentlyContinue; Start-Sleep 1 }
function Hashes($carpeta) { (Get-ChildItem $carpeta -Recurse -File | Where-Object Name -ne 'lumbre.lock' | Sort-Object FullName | ForEach-Object { "$($_.FullName) $((Get-FileHash $_.FullName).Hash)" }) -join "`n" }

# Lo que se guarda no es un enlace: asi Lumbre no llama a Google. Solo se mira que cada version toque su entrada.
# Con la funcion de Windows, la misma que usa Lumbre: cmdkey rechaza estos nombres.
Add-Type @'
using System; using System.Runtime.InteropServices;
public static class Llavero {
  [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)] struct Entrada {
    public uint Flags; public uint Type; public string TargetName; public string Comment; public long LastWritten; public uint Tamano;
    public IntPtr Secreto; public uint Persist; public uint AttributeCount; public IntPtr Attributes; public string TargetAlias; public string UserName;
  }
  [DllImport("advapi32.dll", CharSet = CharSet.Unicode, SetLastError = true, EntryPoint = "CredWriteW")] static extern bool Escribir(ref Entrada e, uint f);
  public static int Poner(string nombre, string usuario, string secreto) {
    var e = new Entrada { Type = 1, Persist = 2, TargetName = nombre, UserName = usuario, Secreto = Marshal.StringToCoTaskMemUni(secreto), Tamano = (uint)(secreto.Length * 2) };
    return Escribir(ref e, 0) ? 0 : Marshal.GetLastWin32Error();
  }
}
'@
function Credencial($servicio) {
  $c = 'abcdef0123456789abcdef0123456789'
  $fallo = [Llavero]::Poner("$c.$servicio", $c, 'inventada'); if ($fallo) { "      error $fallo de Windows" }
  Bien "la entrada de prueba se crea: $servicio" ([bool](cmdkey /list | Select-String -SimpleMatch "$c.$servicio"))
}

# --- El paquete que se sube, firmado; y otro igual con un numero mas, para actualizar.
$clave = [guid]::NewGuid().ToString(); $cert = 'C:\tienda\prueba.pfx'
winapp cert generate --publisher 'CN=63C55E4C-5ED3-4AFD-896A-3B642DA4BA1B' --output $cert --password $clave --install
Copy-Item $Paquete C:\tienda\firmado.msix
winapp sign C:\tienda\firmado.msix $cert --password $clave
if ($LASTEXITCODE) { throw 'No se firma' }
if (-not $Pendiente) {
$siguiente = ([version]$Version).Major, ([version]$Version).Minor, (([version]$Version).Build + 1) -join '.'
& "$PSScriptRoot\empaquetar.ps1" -Exe $Exe -Version $siguiente -Salida C:\tienda\siguiente.msix -Cert $cert -Clave $clave
}
Remove-Item $cert
function Instalar($cual) { Add-AppxPackage "C:\tienda\$cual.msix"; $script:p = Get-AppxPackage gecasas.Lumbre; "instalada $($p.PackageFullName)" }

Despejado; Canal 9222
Parte "la $Vieja de la web, con datos" {
  $i = Start-Process $Web '/S' -Wait -PassThru; Bien 'se instala' ($i.ExitCode -eq 0 -and (Test-Path $programa))
  $env:LUMBRE_APP = $programa; Fase "$PSScriptRoot\completa.mjs" vieja
  if ($Vieja -eq '1.0.0') { Credencial 'Lumbre - Google Calendar' }
}
Parte 'instalar el paquete' {
  Instalar firmado
  Bien 'es el de Partner Center' ($p.Name -eq 'gecasas.Lumbre' -and $p.Publisher -eq 'CN=63C55E4C-5ED3-4AFD-896A-3B642DA4BA1B' -and "$($p.Version)" -eq "$Version.0") $p.PackageFamilyName
  Bien 'sale en el menu Inicio' ([bool](Get-StartApps | Where-Object AppID -eq "$($p.PackageFamilyName)!Lumbre"))
  Bien 'todavia no hay carpeta nueva' (-not (Test-Path $nueva))
}
$env:LUMBRE_APP = "shell:AppsFolder\$($p.PackageFamilyName)!Lumbre"
Parte 'pedir permiso, y salir sin aceptar' {
  Fase "$PSScriptRoot\completa.mjs" permiso; SinNavegador
  Bien 'sigue sin haber carpeta nueva' (-not (Test-Path $nueva))
} -Visto
Parte 'pasar los datos' {
  Canal 9333; $otra = Start-Process $programa -PassThru
  for ($i = 0; $i -lt 60 -and $otra.MainWindowTitle -ne 'Lumbre'; $i++) { Start-Sleep 1; $otra.Refresh() }
  Start-Sleep 6; Canal 9222
  Bien 'la de la web esta abierta' (-not $otra.HasExited) $otra.MainWindowTitle
  Fase "$PSScriptRoot\completa.mjs" mudanza
  if ($Pendiente) { return }
  if ($Vieja -eq '1.0.0') {
    Despejado; Pantalla 'escritorio-despejado'
    Fase "$PSScriptRoot\completa.mjs" juntas
  }
  Fase "$PSScriptRoot\completa.mjs" ajustes
  icacls $nueva
  Bien 'los demas usuarios no pueden leer los datos' ((icacls $nueva | Out-String) -notmatch 'Everyone|BUILTIN\\Users|Authenticated Users')
}
if ($Vieja -eq '1.0.0') {
  Parte 'quitar un calendario en una version no toca la otra' {
    $env:QUITA = 'tienda'; Credencial 'Lumbre (Microsoft Store) - Google Calendar'
    Fase "$PSScriptRoot\completa.mjs" calendario
    # Y al reves, con el enlace de la tienda puesto otra vez.
    $deLaTienda = $env:LUMBRE_APP
    $env:QUITA = 'web'; Credencial 'Lumbre (Microsoft Store) - Google Calendar'
    try { $env:LUMBRE_APP = $programa; Fase "$PSScriptRoot\completa.mjs" calendario } finally { $env:LUMBRE_APP = $deLaTienda }
  }
}
Parte 'quitar la de la web, con sus datos' {
  $antes = Hashes $nueva
  Start-Process "$env:LOCALAPPDATA\Lumbre\uninstall.exe" '/S /DELETEAPPDATA' -Wait
  for ($i = 0; $i -lt 60 -and (Test-Path $programa); $i++) { Start-Sleep -Milliseconds 500 }; Start-Sleep 2
  Bien 'se quita, y sus datos con ella' (-not (Test-Path $programa) -and -not (Test-Path "$web1\lumbre.db"))
  Bien 'no toca la carpeta nueva' ((Hashes $nueva) -eq $antes)
  $env:TRAS = 'quitar-la-otra'; Fase "$PSScriptRoot\completa.mjs" sigue
} -Visto
Parte 'actualizar, desinstalar y volver' {
  $antes = Hashes $nueva
  Instalar siguiente; Bien 'actualiza' ("$($p.Version)" -eq "$siguiente.0"); Bien 'los datos, iguales' ((Hashes $nueva) -eq $antes)
  $env:TRAS = 'actualizar'; Fase "$PSScriptRoot\completa.mjs" sigue
  $antes = Hashes $nueva
  $p | Remove-AppxPackage; Start-Sleep 3
  Bien 'se desinstala' (-not (Get-AppxPackage gecasas.Lumbre))
  Bien 'los datos siguen, byte a byte' ((Hashes $nueva) -eq $antes)
  Bien 'de lo privado no queda nada' (-not (Test-Path "$env:LOCALAPPDATA\Packages\$($p.PackageFamilyName)"))
  Instalar firmado
  $env:TRAS = 'reinstalar'; Fase "$PSScriptRoot\completa.mjs" sigue
  Remove-Item $nueva -Recurse -Force
  Fase "$PSScriptRoot\completa.mjs" retirar
} -Visto
foreach ($idioma in 'en', 'es') {
  Parte "desde cero ($idioma)" {
    # Recien instalada: si no, Lumbre recuerda el ultimo idioma que se eligio aqui, y no propone el del sistema.
    Get-AppxPackage gecasas.Lumbre | Remove-AppxPackage; Start-Sleep 3; Instalar firmado
    $env:IDIOMA = $idioma; $env:LUMBRE_DATOS = "$pruebas\cero-$idioma"
    Fase $probar primera; Fase $probar segunda
  } -Visto
}
Parte 'listas, enlaces, calendario, llavero y segunda carpeta' {
  Get-AppxPackage gecasas.Lumbre | Remove-AppxPackage; Start-Sleep 3; Instalar firmado
  $env:IDIOMA = 'es'; $env:LUMBRE_DATOS = "$pruebas\novedades"
  SinNavegador; Despejado; Fase $probar novedades; Fase $probar novedades-despues
}
Remove-Item Env:LUMBRE_DATOS -ErrorAction SilentlyContinue
foreach ($v in 'LUMBRE_DATOS', 'LUMBRE_GOOGLE', 'LUMBRE_VIEJA', 'WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS') { [Environment]::SetEnvironmentVariable($v, $null, 'User') }
if ($Pendiente) { 'El kit de certificacion ya se paso con este paquete.' } elseif (Test-Path "${env:ProgramFiles(x86)}\Windows Kits\10\App Certification Kit\appcert.exe") {
  Parte 'kit de certificacion' { & "$PSScriptRoot\certificar.ps1" C:\tienda\firmado.msix "$Capturas\kit.xml"; Bien 'el kit no encuentra fallos obligatorios' ($LASTEXITCODE -eq 0) }
} else { 'Este Windows no trae el kit de certificacion: se pasa en los otros.' }

if ($SinWebView) {
  Parte 'sin WebView2' {
    if (-not (Get-AppxPackage gecasas.Lumbre)) { Instalar firmado }
    Get-ChildItem "${env:ProgramFiles(x86)}\Microsoft\EdgeWebView\Application\*\Installer\setup.exe" | ForEach-Object { Start-Process $_ '--uninstall --msedgewebview --system-level --force-uninstall --verbose-logging' -Wait }
    $webview = 'HKLM:\SOFTWARE\WOW6432Node', 'HKCU:\Software' | ForEach-Object { (Get-ItemProperty "$_\Microsoft\EdgeUpdate\Clients\{F3017226-FE2A-4295-8BDF-00C3A9A7E4C5}" -ErrorAction SilentlyContinue).pv } | Where-Object { $_ }
    Bien 'WebView2 se ha quitado' (-not $webview) "$webview"
    # Fuera lo que tape: si no, en la captura no se ve el aviso.
    SinNavegador; (New-Object -ComObject Shell.Application).MinimizeAll(); Start-Sleep 1
    Start-Process $env:LUMBRE_APP
    # Encima de todo, para que se vea aunque salga otra ventana.
    Add-Type @'
using System; using System.Runtime.InteropServices; using System.Text;
public static class Aviso {
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern IntPtr FindWindow(string c, string t);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern IntPtr FindWindowEx(IntPtr p, IntPtr h, string c, string t);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] static extern bool SetWindowPos(IntPtr h, IntPtr d, int x, int y, int w, int a, uint f);
  public static string Leer() {
    IntPtr v = FindWindow("#32770", "Lumbre"), h = IntPtr.Zero; string todo = "";
    if (v == IntPtr.Zero) return todo;
    SetWindowPos(v, (IntPtr)(-1), 0, 0, 0, 0, 0x43);
    while ((h = FindWindowEx(v, h, "Static", null)) != IntPtr.Zero) { var s = new StringBuilder(1000); GetWindowText(h, s, 1000); todo += s.ToString(); }
    return todo;
  }
}
'@
    for ($i = 0; $i -lt 30 -and -not ($dice = [Aviso]::Leer()); $i++) { Start-Sleep 1 }
    Start-Sleep 2; Pantalla 'sin-webview'
    Bien 'dice que falta WebView2 y como ponerlo' ($dice -match 'Microsoft Edge WebView2 Runtime') $dice
    Bien 'es el aviso, y no la ventana de siempre' (-not (Get-Process msedgewebview2 -ErrorAction SilentlyContinue))
    $l = Get-Process lumbre -ErrorAction SilentlyContinue
    Bien 'lo dice en una ventana' ($l -and $l.MainWindowTitle -eq 'Lumbre') "$($l.MainWindowTitle)"
    $l | ForEach-Object { $null = $_.CloseMainWindow(); $null = $_.WaitForExit(10000) }
    Bien 'y al cerrarla no se queda colgada' (-not (Get-Process lumbre -ErrorAction SilentlyContinue))
  }
}
if ($script:malas) { throw "$($script:malas) fallos" }
'Todo bien.'
