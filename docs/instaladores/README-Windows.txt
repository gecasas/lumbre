LUMBRE 1.0.0 FOR WINDOWS 10 AND 11 (64-bit)
https://github.com/gecasas/lumbre


INSTALL OR UPDATE

1. If you already have Lumbre, close it. Don't uninstall the old version.
2. Double-click "Lumbre-1.0.0-Windows.exe" and choose your language.
3. Click "Next" until the end. It doesn't ask for an administrator password.

Updating keeps everything, and Lumbre backs up your data before changing
anything. It works from 0.5.1 and 0.6.0. You can't go back to an older version
without restoring that backup.


IF WINDOWS SHOWS A WARNING

- "Windows protected your PC". It appears because the installer doesn't have a
  paid signature. Click "More info" and then "Run anyway".
- Your browser may say the file "isn't commonly downloaded". It's the same
  thing: choose "Keep".
- To check that the file is the original, open PowerShell in its folder, type
  this and compare the result with SHA256SUMS.txt:

    Get-FileHash Lumbre-1.0.0-Windows.exe

- "Installing WebView2". It's a Microsoft component that nearly every computer
  already has. If it's missing, it's downloaded for you and needs internet.


YOUR DATA

It stays on your computer, in this folder:

  %LOCALAPPDATA%\io.github.gecasas.lumbre

There are no accounts and no telemetry. Lumbre connects to Open-Meteo for the
weather and, only if you add a calendar, to Google. It makes a backup every
day; in Settings you can choose a second folder, on a USB drive for example.


IF SOMETHING ISN'T RIGHT

- The landscape doesn't move: animations are off in Windows. Turn them on in
  Settings, Accessibility, Visual effects (in Windows 10, Ease of Access,
  Display) and open Lumbre again.
- "I couldn't update your data": you haven't lost anything. Close Lumbre and
  open it again. If it still says so, don't click "Start from scratch"; tell us
  at https://github.com/gecasas/lumbre/issues


UNINSTALL

Settings, Apps, Lumbre, "Uninstall". Your data stays. It's only deleted if you
tick "Delete my data too", and then it can't be recovered.


Lumbre is under the MIT licence. Licences for everything made by others are
next to the program, in THIRD-PARTY-LICENSES.txt.
