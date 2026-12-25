# Manda a las ventanas de Lumbre el mismo mensaje que sus botones. `cerrar-otra` cierra solo la ultima que se abrio. Se buscan por el titulo: hay otras auxiliares, invisibles.
param([string]$Que)
Add-Type @'
using System; using System.Collections.Generic; using System.Runtime.InteropServices; using System.Text;
public static class Ventanas {
  delegate bool Paso(IntPtr h, IntPtr l);
  [DllImport("user32.dll")] static extern bool EnumWindows(Paso p, IntPtr l);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] public static extern bool IsIconic(IntPtr h);
  [DllImport("user32.dll")] public static extern bool PostMessage(IntPtr h, uint m, IntPtr w, IntPtr l);
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint p);
  public static uint Proceso(IntPtr h) { uint p; GetWindowThreadProcessId(h, out p); return p; }
  public static List<IntPtr> Lumbre() {
    var r = new List<IntPtr>();
    EnumWindows((h, l) => { var s = new StringBuilder(99); GetWindowText(h, s, 99); if (s.ToString() == "Lumbre" && IsWindowVisible(h)) r.Add(h); return true; }, IntPtr.Zero);
    return r;
  }
}
'@
$orden = @{ minimizar = 0xF020; restaurar = 0xF120; cerrar = 0xF060; 'cerrar-otra' = 0xF060 }[$Que]
$todas = @([Ventanas]::Lumbre())
if ($Que -eq 'cerrar-otra') { $todas = @($todas | Sort-Object { (Get-Process -Id ([Ventanas]::Proceso($_))).StartTime } | Select-Object -Last 1) }
foreach ($h in $todas) { [Ventanas]::PostMessage($h, 0x0112, [IntPtr]$orden, [IntPtr]::Zero) | Out-Null }
Start-Sleep 1
if ($Que -notlike 'cerrar*') { foreach ($h in $todas) { "$h minimizada=$([Ventanas]::IsIconic($h))" } }
