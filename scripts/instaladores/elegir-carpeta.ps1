# Maneja la ventana de Windows de elegir carpeta, como una persona: escribe la ruta y acepta.
param([string]$Ruta, [string]$Captura)
Add-Type -AssemblyName UIAutomationClient, UIAutomationTypes, System.Windows.Forms, System.Drawing
$A = [Windows.Automation.AutomationElement]; $E = [Windows.Automation.TreeScope]
function Por($propiedad, $valor) { New-Object Windows.Automation.PropertyCondition $propiedad, $valor }
$dialogo = $null
for ($i = 0; $i -lt 60 -and -not $dialogo; $i++) {
  Start-Sleep -Milliseconds 500
  # Es una ventana de la app: cuelga de la suya.
  $dialogo = $A::RootElement.FindFirst($E::Descendants, (New-Object Windows.Automation.AndCondition (Por $A::ClassNameProperty '#32770'), (Por $A::ProcessIdProperty (Get-Process lumbre | Select-Object -First 1).Id)))
}
if (-not $dialogo) { 'No sale la ventana de elegir carpeta'; exit 1 }
"ventana: $($dialogo.Current.Name)"
$b = [Windows.Forms.Screen]::PrimaryScreen.Bounds; $f = New-Object Drawing.Bitmap $b.Width, $b.Height
[Drawing.Graphics]::FromImage($f).CopyFromScreen(0, 0, 0, 0, $b.Size); $f.Save($Captura)
$campo = $dialogo.FindFirst($E::Descendants, (New-Object Windows.Automation.AndCondition (Por $A::AutomationIdProperty '1152'), (Por $A::ClassNameProperty 'Edit')))
$campo.GetCurrentPattern([Windows.Automation.ValuePattern]::Pattern).SetValue($Ruta)
$dialogo.FindFirst($E::Children, (Por $A::AutomationIdProperty '1')).GetCurrentPattern([Windows.Automation.InvokePattern]::Pattern).Invoke()
'aceptada'
