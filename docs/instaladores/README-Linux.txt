LUMBRE 1.0.0 FOR LINUX (Ubuntu, Kubuntu, Linux Mint, Debian…)
https://github.com/gecasas/lumbre

For 64-bit computers (Intel or AMD) with Ubuntu 22.04, Debian 12, Linux Mint 21
or later.


INSTALL OR UPDATE

Open a terminal in the folder with the file and type:

  sudo apt install ./Lumbre-1.0.0-Linux.deb

It does both. You can also double-click the file and choose "Install" in your
software centre, which may warn you that it doesn't come from there.
If you see a note at the end about "_apt" that finishes with "Permission
denied", ignore it: Lumbre is installed.

Updating keeps everything, and Lumbre backs up your data before changing
anything. It works from 0.5.1 and 0.6.0. If Lumbre is open, it's closed for
you. You can't go back to an older version without restoring that backup.

To check that the file is the original, with SHA256SUMS.txt next to it:

  sha256sum -c --ignore-missing SHA256SUMS.txt


YOUR DATA

It stays on your computer, in this hidden folder inside your home folder:

  .local/share/io.github.gecasas.lumbre

There are no accounts and no telemetry. Lumbre connects to Open-Meteo for the
weather and, only if you add a calendar, to Google. It makes a backup every
day; in Settings you can choose a second folder, on a USB drive for example.


IF SOMETHING ISN'T RIGHT

- The landscape doesn't move: animations are off in your system. Turn them on
  in Accessibility (in Kubuntu, search for "animation" in System Settings) and
  open Lumbre again.
- "I couldn't update your data": you haven't lost anything. Close Lumbre and
  open it again. If it still says so, don't click "Start from scratch"; tell us
  at https://github.com/gecasas/lumbre/issues


UNINSTALL

  sudo apt remove lumbre

Your data stays. To delete it, delete the folder above.


Lumbre is under the MIT licence. Licences for everything made by others are
installed in /usr/share/doc/lumbre.
