# Maneja la ventana de Windows de elegir carpeta: con el raton de verdad y, si no basta, escribiendo con
# los mensajes de Windows: en los equipos de GitHub la accesibilidad no deja escribir en ese campo.
param([string]$Ruta, [string]$Captura)
Add-Type -AssemblyName UIAutomationClient, UIAutomationTypes, WindowsBase, System.Windows.Forms, System.Drawing
Add-Type @'
using System; using System.Runtime.InteropServices; using System.Text;
public static class Dialogo {
  delegate bool Paso(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] static extern bool EnumWindows(Paso p, IntPtr l);
  [DllImport("user32.dll")] static extern bool EnumChildWindows(IntPtr h, Paso p, IntPtr l);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetClassName(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] static extern int GetDlgCtrlID(IntPtr h);
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint p);
  [DllImport("user32.dll")] public static extern bool SetForegroundWindow(IntPtr h);
  [DllImport("user32.dll")] static extern bool PostMessage(IntPtr h, uint m, IntPtr w, IntPtr l);
  [DllImport("user32.dll", CharSet = CharSet.Unicode, EntryPoint = "SendMessageW")] static extern IntPtr Mandar(IntPtr h, uint m, IntPtr w, string l);
  [DllImport("user32.dll", CharSet = CharSet.Unicode, EntryPoint = "SendMessageW")] static extern IntPtr Leer(IntPtr h, uint m, IntPtr w, StringBuilder l);
  static string Clase(IntPtr h) { var s = new StringBuilder(99); GetClassName(h, s, 99); return s.ToString(); }
  public static string Titulo(IntPtr h) { var s = new StringBuilder(200); GetWindowText(h, s, 200); return s.ToString(); }
  public static IntPtr Buscar(uint proceso) {
    var r = IntPtr.Zero;
    EnumWindows((h, l) => { uint p; GetWindowThreadProcessId(h, out p); if (p == proceso && IsWindowVisible(h) && Clase(h) == "#32770") r = h; return true; }, IntPtr.Zero);
    return r;
  }
  static IntPtr Hijo(IntPtr d, int id, string clase) {
    var r = IntPtr.Zero;
    EnumChildWindows(d, (h, l) => { if (GetDlgCtrlID(h) == id && Clase(h) == clase) r = h; return true; }, IntPtr.Zero);
    return r;
  }
  public static IntPtr Campo(IntPtr d) { return Hijo(d, 1152, "Edit"); }
  public static string Texto(IntPtr h) { var s = new StringBuilder(1000); Leer(h, 0x000D, (IntPtr)1000, s); return s.ToString(); }
  public static void Escribir(IntPtr h, string t) { Mandar(h, 0x000C, IntPtr.Zero, t); }
  public static IntPtr Boton(IntPtr d) { return Hijo(d, 1, "Button"); }
  public static void Aceptar(IntPtr d) { PostMessage(d, 0x0111, (IntPtr)1, Boton(d)); }
  public static void Cancelar(IntPtr d) { PostMessage(d, 0x0111, (IntPtr)2, IntPtr.Zero); }
  [DllImport("user32.dll")] static extern bool SetCursorPos(int x, int y);
  [DllImport("user32.dll")] static extern void mouse_event(uint f, int x, int y, int d, UIntPtr e);
  public static void Clic(int x, int y) { SetCursorPos(x, y); System.Threading.Thread.Sleep(200); mouse_event(2, 0, 0, 0, UIntPtr.Zero); mouse_event(4, 0, 0, 0, UIntPtr.Zero); }
}
'@
$proceso = 0; $d = [IntPtr]::Zero
for ($i = 0; $i -lt 40 -and $d -eq [IntPtr]::Zero; $i++) {
  Start-Sleep -Milliseconds 500
  foreach ($p in @(Get-Process lumbre -ErrorAction SilentlyContinue)) { if ($d -eq [IntPtr]::Zero) { $proceso = $p.Id; $d = [Dialogo]::Buscar($proceso) } }
}
if ($d -eq [IntPtr]::Zero) { 'No sale la ventana de elegir carpeta'; exit 1 }
"ventana: $([Dialogo]::Titulo($d))"
Start-Sleep 2
# Que falle una captura no corta la prueba.
function Foto($ruta) {
  try {
    $b = [Windows.Forms.Screen]::PrimaryScreen.Bounds; $f = New-Object Drawing.Bitmap $b.Width, $b.Height
    [Drawing.Graphics]::FromImage($f).CopyFromScreen(0, 0, 0, 0, $b.Size); $f.Save($ruta)
  } catch { "sin captura: $_" }
}
function Cerrada { for ($i = 0; $i -lt 16; $i++) { if ([Dialogo]::Buscar($proceso) -eq [IntPtr]::Zero) { return $true }; Start-Sleep -Milliseconds 250 }; $false }

# Como una persona: un clic en la carpeta, que esta a la vista, y otro en el boton de aceptar.
$nombre = Split-Path $Ruta -Leaf
$A = [Windows.Automation.AutomationElement]
function Pulsar($r) { [Dialogo]::Clic([int]($r.X + [Math]::Min(40, $r.Width / 2)), [int]($r.Y + $r.Height / 2)); Start-Sleep 1 }
[Dialogo]::SetForegroundWindow($d) | Out-Null; Start-Sleep 1
try {
  $ventana = $A::FromHandle($d)
  $quien = New-Object Windows.Automation.AndCondition (New-Object Windows.Automation.PropertyCondition $A::NameProperty, $nombre), (New-Object Windows.Automation.PropertyCondition $A::ControlTypeProperty, ([Windows.Automation.ControlType]::ListItem))
  $fila = $ventana.FindFirst([Windows.Automation.TreeScope]::Descendants, $quien)
  if ($fila) {
    Pulsar $fila.Current.BoundingRectangle
    "campo: $([Dialogo]::Texto([Dialogo]::Campo($d)))"; Foto $Captura
    Pulsar ($A::FromHandle([Dialogo]::Boton($d)).Current.BoundingRectangle)
    if (Cerrada) { 'aceptada con el raton'; exit 0 }
  } else { 'no se ve la carpeta en la lista' }
} catch { "raton: $_" }
Foto ($Captura -replace '\.png$', '-raton.png')

# Lo mismo escribiendo: primero solo el nombre y despues la ruta entera.
foreach ($t in $nombre, $Ruta) {
  [Dialogo]::Escribir([Dialogo]::Campo($d), $t); Start-Sleep 1
  [Dialogo]::Aceptar($d)
  if (Cerrada) { "aceptada escribiendo $t"; exit 0 }
}
Foto ($Captura -replace '\.png$', '-escrita.png')
# Se cancela para que la prueba pueda seguir con lo demas.
[Dialogo]::Cancelar($d); "sigue abierta; cancelada: $(Cerrada)"; exit 1
