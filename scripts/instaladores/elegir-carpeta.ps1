# Maneja la ventana de Windows de elegir carpeta: escribe la ruta y acepta. Se hace con los mensajes de Windows, porque
# en los equipos de GitHub la automatizacion de accesibilidad no deja escribir en ese campo. Si no basta, con el teclado.
param([string]$Ruta, [string]$Captura)
Add-Type -AssemblyName System.Windows.Forms, System.Drawing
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
  public static void Aceptar(IntPtr d) { PostMessage(d, 0x0111, (IntPtr)1, Hijo(d, 1, "Button")); }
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
function Foto($ruta) {
  $b = [Windows.Forms.Screen]::PrimaryScreen.Bounds; $f = New-Object Drawing.Bitmap $b.Width, $b.Height
  [Drawing.Graphics]::FromImage($f).CopyFromScreen(0, 0, 0, 0, $b.Size); $f.Save($ruta)
}
function Cerrada { for ($i = 0; $i -lt 16; $i++) { if ([Dialogo]::Buscar($proceso) -eq [IntPtr]::Zero) { return $true }; Start-Sleep -Milliseconds 250 }; $false }

$campo = [Dialogo]::Campo($d)
if ($campo -ne [IntPtr]::Zero) {
  [Dialogo]::Escribir($campo, $Ruta); Start-Sleep 1
  "campo: $([Dialogo]::Texto($campo))"
  Foto $Captura
  [Dialogo]::Aceptar($d)
  if (Cerrada) { 'aceptada con mensajes'; exit 0 }
} else { 'sin campo'; Foto $Captura }

# El cursor ya esta en el campo al abrirse. Los signos que `SendKeys` entiende como teclas van entre llaves.
[Dialogo]::SetForegroundWindow($d) | Out-Null; Start-Sleep 1
[Windows.Forms.SendKeys]::SendWait('{HOME}+{END}' + ($Ruta -replace '([+^%~(){}\[\]])', '{$1}')); Start-Sleep 1
Foto ($Captura -replace '\.png$', '-teclado.png')
foreach ($vez in 1..2) { [Windows.Forms.SendKeys]::SendWait('{ENTER}'); if (Cerrada) { "aceptada con el teclado ($vez)"; exit 0 } }
'sigue abierta'; exit 1
