**English** · [Español](README.es.md)

# Lumbre

A personal planner that lives on your computer, with a pixel art Málaga that lives on top of it.

![The bay of Málaga at sunset in pixel art: the cathedral, the Alcazaba, Gibralfaro castle, the lighthouse and a sailing boat](docs/imagenes/paisaje.png)

<p>
  <a href="https://apps.microsoft.com/detail/9n3x1rptzm0w"><picture><source media="(prefers-color-scheme: dark)" srcset="https://get.microsoft.com/images/en-us%20light.svg"><img src="https://get.microsoft.com/images/en-us%20dark.svg" height="56" alt="Get Lumbre from the Microsoft Store"></picture></a>&nbsp;&nbsp;&nbsp;
  <a href="https://github.com/gecasas/lumbre/releases/download/v1.0.0/Lumbre-1.0.0-Linux.deb"><img src="docs/imagenes/en/boton-linux.png" height="56" alt="Download for Linux"></a>
</p>

*Lumbre* is Spanish for the fire you gather round at home. You light one for each habit, and it grows for as long as you look after it. Everything else a day needs is there too: your calendar, goals, lists, money and how you're feeling. No account, no subscription, nothing to sign up for. In English and Spanish.

## Today

![The Today screen: the landscape at sunset, the date, the time and the weather, and four habits, each with its own fire](docs/imagenes/en/hoy.png)

One screen with what matters now. Tick a habit, note how you slept, see what's coming up and empty your head into “When I can”. If you write “dentist Thu 16:30” there, it goes on the calendar.

### Fires instead of streaks

![The seven fires, from a spark on day 1 to a blue flame in a golden bowl after 365 days](docs/imagenes/en/fuegos.png)

Miss a day and the fire goes out, but life happens: each habit can have its own days off, and a pause for a trip or the flu freezes everything. There are yes-or-no habits, ones you count, ones you measure and ones you're trying to quit.

![The habits table with the week, each streak and the best one so far](docs/imagenes/en/habitos.png)

### Calendar, with Google's next to it

![A week on the calendar, with Lumbre's own events and others marked with a G that come from Google Calendar](docs/imagenes/en/semana.png)

Drag across a gap to add something and pull its edge to make it longer. Your Google calendars can sit alongside, read-only: Lumbre never changes anything there.

### Goals, one step at a time

![A mind map with three goals and their steps, some already ticked](docs/imagenes/en/mapa.png)

As a list or as a mind map. Finish a step and look up at the landscape.

### Lists for everything else

![A list of films as cards, with stars, comments and favourites](docs/imagenes/en/peliculas.png)

Films, books, places to eat, gift ideas or whatever you like, with the fields you choose. And a “Pick for me” button for when nobody can decide.

### The wheel and the money

![The habit wheel: a chart with one spoke per habit and its percentage over the last 30 days](docs/imagenes/en/rueda.png)

![The money screen: the month's balance, the limit, six months of income and spending and where it goes](docs/imagenes/en/dinero.png)

The wheel shows which part of your life is getting less attention. Money is deliberately simple: what comes in, what goes out and how much is left until the end of the month.

### Four styles, nine colour schemes

![Today in the Clean, Editorial and Tactile styles, and in Pixel with the Gazpacho colours](docs/imagenes/en/estilos.webp)

Pixel, Clean, Editorial and Tactile, with any of the nine colour schemes. The landscape is always pixel art.

## The living landscape

![A whole summer day in eight seconds: dawn, the sun crossing the bay, dusk, and the moon over the lit city](docs/imagenes/un-dia.gif)

The sun and the moon are where they'd be in your city at this very minute. If it's raining outside, it rains in here. Jacarandas bloom in spring, parasols come out in summer, someone sells roast chestnuts in autumn and at Christmas they put the lights up.

![Four moments: a spring morning, an August fair night, a rainy autumn evening and a snowy Christmas](docs/imagenes/estaciones.png)

And things happen. A cat on the rooftops, a man who fishes out an old boot, dolphins. Look up at the right moment and you may catch something you won't see again for months:

![A long red dragon flies across the sunset, past the cathedral tower](docs/imagenes/dragon.gif)

![Don Chapapote, a monster made of tar, rises out of the harbour and a small hero with a fishing rod takes him on. At double speed](docs/imagenes/don-chapapote.gif)

There are 55 trophies, from bronze to ruby, and the album keeps the ones you've seen for yourself. Some come round every day. One only happens for about two hours, one night a year.

![The album: 38 of 55 trophies, with a picture of each one](docs/imagenes/en/album.png)

They say the lighthouse knows more than it lets on. In Málaga it's a she, *la Farola*, and she only talks to people who insist.

## Install

### Windows 10 and 11 (64-bit)

[Install Lumbre from the Microsoft Store](https://apps.microsoft.com/detail/9n3x1rptzm0w). It's free, signed by Microsoft and updates itself.

### Linux (Ubuntu 22.04, Debian 12, Mint 21 or later)

Download [Lumbre-1.0.0-Linux.deb](https://github.com/gecasas/lumbre/releases/download/v1.0.0/Lumbre-1.0.0-Linux.deb) and, in the same folder:

```sh
sudo apt install ./Lumbre-1.0.0-Linux.deb
```

### If you already had the .exe

1. Close Lumbre and install [the one from the Microsoft Store](https://apps.microsoft.com/detail/9n3x1rptzm0w), without uninstalling the other.
2. Open it, choose your language and accept. Your data is copied across, and the original isn't touched.
3. Check that everything is there. In Settings, connect Google Calendar again and choose the second backup folder, if you used them: those two aren't copied.
4. Uninstall the other one.

From then on, use only the one from the Store: what you write in one doesn't reach the other.

### Update

On Windows, the Microsoft Store updates Lumbre for you. On Linux, install the new version on top of the old one, without uninstalling anything. Either way your data stays, and Lumbre makes a backup before changing it.

<details>
<summary><b>Other ways to install</b></summary>

<br>

There's also an installer for Windows, [Lumbre-1.0.0-Windows.exe](https://github.com/gecasas/lumbre/releases/download/v1.0.0/Lumbre-1.0.0-Windows.exe). It isn't signed, so Windows may show a warning or block it. If that happens, use [the Microsoft Store](https://apps.microsoft.com/detail/9n3x1rptzm0w) instead of turning off any protection.

It doesn't update itself: install each new version on top of the old one.

To check the file, compare its SHA-256 with this one, which is also in [SHA256SUMS.txt](https://github.com/gecasas/lumbre/releases/download/v1.0.0/SHA256SUMS.txt):

```
cd340ae71ad0a6deda45851b7e9f1b57362a9b66bfa5dba211b569f995fe05bf
```

```powershell
Get-FileHash Lumbre-1.0.0-Windows.exe
```

</details>

## Privacy

Your data is in a database on your computer and nowhere else. No accounts, no telemetry, no ads.

| Version | Where your data is |
|---|---|
| Microsoft Store | `C:\Users\<you>\Lumbre` |
| Windows, with the .exe | `%LOCALAPPDATA%\io.github.gecasas.lumbre` |
| Linux | `~/.local/share/io.github.gecasas.lumbre` |

Uninstalling the Microsoft Store version doesn't delete your data: if you install it again, it's still there. The .exe one asks. How to delete everything is in the [privacy policy](PRIVACY.md#how-to-delete-everything).

This is everything Lumbre connects to:

| Where | When | What it sends |
|---|---|---|
| `api.open-meteo.com` | For today's weather | The city's coordinates, to two decimal places |
| `archive-api.open-meteo.com` | Once for each new city, to know what counts as cold or hot there | The city's coordinates and the last five years |
| `geocoding-api.open-meteo.com` | When you search for a city in Settings | What you type |
| `calendar.google.com` | Only if you connect a calendar | The calendar's own secret address, to download it |

Links open in your browser, and only when you click them. The Microsoft Store takes care of its updates, not Lumbre. On Windows it needs Microsoft's WebView2, which nearly every computer has: if it's missing, the Store version tells you where to get it and the .exe downloads it.

A Google calendar's secret address works like a password, so it's kept in the system keychain and never in the database, the backups or the exports. Lumbre makes a backup every day and keeps the last 14, in a second folder too if you choose one. You can export everything as JSON whenever you like. Backups and exports aren't encrypted.

Weather data by [Open-Meteo](https://open-meteo.com/), under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Lumbre simplifies it and works out the averages.

## For developers

[Tauri 2](https://tauri.app) and Rust, with SQLite, behind a React 19 and TypeScript interface. The landscape is a canvas drawn by hand, with no game engine or image files. The code, its comments and the internal docs are in Spanish.

```
src/            the interface, one folder per area
  paisaje/      the landscape: engine, city, sun and moon, and one file per event in sorpresas/
  idioma/       every visible text, in Spanish and English
src-tauri/src/  the database, the backups, the keychain and Google Calendar
scripts/        tests of the installed app, screenshots and simulations
docs/           the specification, the decisions and the measurements
```

You need Node 22, stable Rust and [Tauri's dependencies](https://tauri.app/start/prerequisites/). It's developed on Kubuntu 26.04.

```sh
npm install
npm run app        # the app, in development, with its own data folder
npm run dev        # just the interface, with made-up data, at http://localhost:1420
npm run check      # types, lint, tests and Rust
npm run compilar   # production build, in src-tauri/target/release/lumbre
```

A few decisions that were fun to make:

- **Twelve frames a second, on purpose.** In WebKit, animating a single pixel at 12 fps already takes 11.5% of a core: the cost is showing each frame, not drawing it. So the whole landscape shares one clock and one canvas about 430 pixels wide, scaled up by a whole number. At 1920 × 1080 the app takes 14–15% of a core, and the landscape stops when the window is hidden. It's ready to use in 1.6 seconds. Measured on the laptop it's developed on.
- **240 simulated years to hand out the trophies.** How rare is a dragon? A script put 60 made-up people in front of the landscape for four years each, with Málaga's real hourly weather from 2022 to 2025. The results are in [docs/TROFEOS.md](docs/TROFEOS.md).
- **Updating can't leave you halfway.** Before touching the database, Lumbre makes a copy, opens it and checks it. Then all the changes go in as one transaction, or none do. The tests update from the versions people already had and compare every row.
- **The rules don't know what day it is.** Streaks, scores and dates are pure functions that receive today's date, so a test can visit any 29 February without waiting for it.
- **Every combination gets looked at.** One test checks the contrast of the 36 combinations of style and colour. Another script opens every screen, clicks everything it finds and looks for text that's cut off, in both languages.

How it was built, and what's still to be checked, is in [docs/PROGRESO.md](docs/PROGRESO.md), in Spanish. More commands and how the installers are made, in [docs/DESARROLLO.md](docs/DESARROLLO.md). Changes are in the [changelog](CHANGELOG.md).

## Who made it

Conceived and directed by Germán Casas, and developed with [Claude Code](https://claude.com/claude-code).

[MIT licence](LICENSE). The fonts and libraries by other people are in [CREDITOS.md](CREDITOS.md), and their licences come with the app.
