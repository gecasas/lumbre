# Solo en un equipo de usar y tirar: quita lo que el Windows 11 de GitHub deja encima del escritorio, que no ha acabado su primer
# inicio de sesion (actions/runner-images, incidencia 14069): la pantalla de privacidad, el menu Inicio abierto y una actualizacion de WSL.
if ($env:GITHUB_ACTIONS -ne 'true') { throw 'Solo en GitHub Actions: cierra programas.' }
$k = 'HKLM:\SOFTWARE\Policies\Microsoft\Windows\OOBE'
New-Item $k -Force | Out-Null; Set-ItemProperty $k DisablePrivacyExperience 1
$k = 'HKCU:\Software\Microsoft\Windows\CurrentVersion\UserProfileEngagement'
New-Item $k -Force | Out-Null; Set-ItemProperty $k ScoobeSystemSettingEnabled 0
Get-Process UserOOBEBroker, WWAHost, wsl -ErrorAction SilentlyContinue | ForEach-Object { "      cierra $($_.ProcessName)"; Stop-Process -Id $_.Id -Force -ErrorAction SilentlyContinue }
Start-Sleep 2
Add-Type @'
using System; using System.Runtime.InteropServices; using System.Text;
public static class Escritorio {
  [StructLayout(LayoutKind.Sequential)] public struct Punto { public int X; public int Y; }
  [DllImport("user32.dll")] static extern IntPtr WindowFromPoint(Punto p);
  [DllImport("user32.dll")] static extern IntPtr GetAncestor(IntPtr h, uint f);
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint p);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetClassName(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern IntPtr FindWindow(string c, string t);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
  [DllImport("dwmapi.dll")] static extern int DwmGetWindowAttribute(IntPtr h, int a, out int v, int n);
  [DllImport("user32.dll")] static extern void keybd_event(byte k, byte s, uint f, UIntPtr e);
  public static bool Inicio() {
    var h = FindWindow("Windows.UI.Core.CoreWindow", "Start"); int oculta = 0;
    if (h == IntPtr.Zero) return false;
    DwmGetWindowAttribute(h, 14, out oculta, 4);
    return IsWindowVisible(h) && oculta == 0;
  }
  public static void Escape() { keybd_event(0x1B, 0, 0, UIntPtr.Zero); keybd_event(0x1B, 0, 2, UIntPtr.Zero); }
  public static string EnMedio() {
    var h = GetAncestor(WindowFromPoint(new Punto { X = 512, Y = 384 }), 2); uint p; GetWindowThreadProcessId(h, out p);
    var s = new StringBuilder(200); GetClassName(h, s, 200);
    string quien = "?"; try { quien = System.Diagnostics.Process.GetProcessById((int)p).ProcessName; } catch {}
    return quien + " " + s;
  }
}
'@
if ([Escritorio]::Inicio()) { '      cierra el menu Inicio'; [Escritorio]::Escape(); Start-Sleep 1 }
(New-Object -ComObject Shell.Application).MinimizeAll(); Start-Sleep 1
"      en medio de la pantalla queda: $([Escritorio]::EnMedio())"
