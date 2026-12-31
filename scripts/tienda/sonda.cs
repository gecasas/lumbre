// Un programa minimo que va dentro del paquete de prueba y cuenta que ve desde alli. Lo que dice va a un archivo.
using System; using System.Diagnostics; using System.IO; using System.Runtime.InteropServices; using System.Text;
static class Sonda {
  [DllImport("kernel32.dll", CharSet = CharSet.Unicode)] static extern int GetCurrentPackageFullName(ref int n, StringBuilder s);
  [StructLayout(LayoutKind.Sequential, CharSet = CharSet.Unicode)] struct Cred { public int Flags, Type; public string Target, Comment; public long Written; public int Size; public IntPtr Blob; public int Persist, Count; public IntPtr Attributes; public string Alias, User; }
  [DllImport("advapi32.dll", CharSet = CharSet.Unicode, SetLastError = true)] static extern bool CredWriteW(ref Cred c, int f);
  [DllImport("advapi32.dll", CharSet = CharSet.Unicode, SetLastError = true)] static extern bool CredReadW(string t, int tipo, int f, out IntPtr c);
  static string Paquete() { int n = 0; GetCurrentPackageFullName(ref n, null); var s = new StringBuilder(n + 1); int r = GetCurrentPackageFullName(ref n, s); return r == 0 ? s.ToString() : "ninguno (" + r + ")"; }
  static string Hacer(string[] a) {
    switch (a.Length == 0 ? "quien" : a[0]) {
      case "quien": return "paquete=" + Paquete() + " casa=" + Environment.GetFolderPath(Environment.SpecialFolder.UserProfile) + " local=" + Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData) + " documentos=" + Environment.GetFolderPath(Environment.SpecialFolder.MyDocuments) + " proceso=" + Environment.GetEnvironmentVariable("SONDA_PROCESO") + " usuario=" + Environment.GetEnvironmentVariable("SONDA_USUARIO") + " 64=" + Environment.Is64BitProcess;
      case "escribir": Directory.CreateDirectory(Path.GetDirectoryName(a[1])); File.WriteAllText(a[1], a[2]); return "bien";
      case "anadir": using (var f = new FileStream(a[1], FileMode.Open, FileAccess.ReadWrite)) { f.Seek(0, SeekOrigin.End); var b = Encoding.UTF8.GetBytes(a[2]); f.Write(b, 0, b.Length); } return "bien";
      case "leer": return File.ReadAllText(a[1]);
      case "copiar": File.Copy(a[1], a[2], true); return "bien";
      case "mover": File.Move(a[1], a[2]); return "bien";
      case "borrar": File.Delete(a[1]); return "bien";
      case "listar": return string.Join("|", Directory.GetFileSystemEntries(a[1]));
      // Como hace Lumbre para saber si otra esta abierta, pero solo con permiso de lectura.
      case "cerrojo": using (var f = new FileStream(a[1], FileMode.Open, FileAccess.Read, FileShare.ReadWrite)) { try { f.Lock(0, long.MaxValue); f.Unlock(0, long.MaxValue); return "libre"; } catch (IOException) { return "ocupado"; } }
      case "retener": using (var f = new FileStream(a[1], FileMode.Open, FileAccess.Read, FileShare.ReadWrite)) { f.Lock(0, long.MaxValue); File.WriteAllText(@"C:\sonda\retenido.txt", "si"); System.Threading.Thread.Sleep(int.Parse(a[2])); return "bien"; }
      case "cred-escribir": { var b = Encoding.Unicode.GetBytes("inventado"); var c = new Cred { Type = 1, Target = a[1], User = "prueba", Persist = 2, Size = b.Length, Blob = Marshal.AllocHGlobal(b.Length) }; Marshal.Copy(b, 0, c.Blob, b.Length); return CredWriteW(ref c, 0) ? "bien" : "error " + Marshal.GetLastWin32Error(); }
      case "cred-leer": { IntPtr p; return CredReadW(a[1], 1, 0, out p) ? "esta" : "error " + Marshal.GetLastWin32Error(); }
      case "abrir": Process.Start("explorer.exe", a[1]); return "bien";
      default: return "orden desconocida";
    }
  }
  static int Main(string[] a) {
    string r;
    try { r = Hacer(a); } catch (Exception e) { r = "EXCEPCION " + e.GetType().Name + ": " + e.Message; }
    Directory.CreateDirectory(@"C:\sonda");
    File.WriteAllText(@"C:\sonda\salida.tmp", r);
    if (File.Exists(@"C:\sonda\salida.txt")) File.Delete(@"C:\sonda\salida.txt");
    File.Move(@"C:\sonda\salida.tmp", @"C:\sonda\salida.txt");
    return r.StartsWith("EXCEPCION") ? 1 : 0;
  }
}
