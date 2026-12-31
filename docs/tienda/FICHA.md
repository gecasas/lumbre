# Ficha de la Microsoft Store

Lo que hay que pegar en Partner Center, campo a campo. Comprobado con la documentación de Microsoft el 31 de diciembre de 2026. Nada de esto se envía solo.

La política de privacidad se enlaza en `main`: no hay que mover ni borrar `PRIVACY.md` y `PRIVACIDAD.md`, que también se abren desde la app.

Reglas para cambiarlo: la descripción no lleva enlaces y dice al principio que hace falta WebView2 (política 10.2.4); en las palabras clave no van nombres de otros productos, y todo tiene que ser verdad en la app.

## Precio y disponibilidad (*Pricing and availability*)

- **Markets:** todos.
- **Audience:** Public. **Discoverability:** *Make this product available and discoverable in the Store*.
- **Schedule:** como viene.
- **Base price:** Free. **Free trial:** No free trial.

## Propiedades (*Properties*)

- **Category:** Productivity. **Secondary category:** Lifestyle.
- **¿Accede, recoge o transmite información personal?:** Yes. Lo exige la política 10.5.1 a cualquier programa de escritorio, aunque no la envíe a nadie.
- **Privacy policy URL:** `https://github.com/gecasas/lumbre/blob/main/PRIVACY.md`
- **Website:** `https://github.com/gecasas/lumbre`
- **Support contact info:** `https://github.com/gecasas/lumbre/issues`
- **Product declarations:** dejar marcadas solo las que vengan puestas y sean verdad. Lumbre no hace compras, no graba y no usa IA.
- **System requirements:** teclado y ratón. Nada más.

## Clasificación por edades (*Age ratings*)

El cuestionario es de IARC y solo se ve dentro de Partner Center: estas son las respuestas que salen de lo que hay en la app, no el texto exacto de las preguntas.

- **Tipo de app:** utilidad, productividad u otros. No es un juego: los trofeos se dan por mirar, sin jugar ni apostar.
- **Violencia:** leve y de dibujos. Un héroe con una caña de pescar se enfrenta a un monstruo de alquitrán de pocos píxeles, sin sangre ni heridos. También hay un tiburón, un calamar gigante y un barco fantasma.
- **Miedo:** no más que eso.
- **Alcohol, tabaco y drogas:** solo menciones. La plantilla propone «dejar de fumar», una lista tiene el dibujo de una copa y un ejemplo nombra un moscatel. No se ve a nadie bebiendo ni fumando.
- **Sexo, desnudos, lenguaje soez, apuestas, odio:** no.
- **Los usuarios hablan entre ellos o comparten contenido:** no.
- **Comparte la ubicación con otros:** no. La ciudad se escribe a mano.
- **Compras:** no.
- **Navegador o internet sin límites:** no. Los enlaces se abren en el navegador de cada uno.

## Paquete (*Packages*)

- Subir `Lumbre-1.0.0-Tienda.msix`. Va sin firmar a propósito: lo firma Microsoft. Su SHA-256 es `1359626527e543a0d8353cfc6d00dd221f2a719877c6496274dd543b32b51e46`.
- **Device family:** solo Windows 10/11 Desktop.

## Opciones del envío (*Submission options*)

- **Publishing hold options:** *Don't publish this submission until I select Publish now*. Así, aunque la aprueben, no sale hasta que se pulse.

### Por qué `runFullTrust`

```
Lumbre is a classic Win32 desktop application built with Tauri 2 (a native Rust executable that shows its interface in Microsoft Edge WebView2). It is packaged as MSIX with EntryPoint="Windows.FullTrustApplication", and that kind of application needs runFullTrust to start. It does not ask for any other capability.

What the app does with it:
- Starts its only process, lumbre.exe, as a normal desktop program with the user's own permissions.
- Keeps the user's data in a visible folder of their profile, %USERPROFILE%\Lumbre, so their planner and its backups are not lost if the app is uninstalled or reset.
- Writes backups to a second folder only if the user picks one in the standard Windows folder dialog, and exports to Documents\Lumbre only when the user clicks Export.
- Saves nothing until the user accepts, on the first screen after the language, that Lumbre keeps their data on this computer.
- After that, copies the data of the version downloaded from our website, if there is one, without changing the original.
- Keeps the private address of a Google calendar, only if the user connects one, in Windows Credential Manager.
- Opens links in the default browser and its own data folder in File Explorer, only when the user clicks.

It never asks for elevation, installs no services or drivers, does not run in the background or at startup, and does not change Windows settings.
```

### Notas para quien la revise (*Notes for certification*)

Ocupan menos de 2000 caracteres: es el límite que Microsoft da para los programas `.exe`; para MSIX no dice ninguno.

```
31 December 2026

Thank you for reviewing Lumbre. No account, password or purchase is needed.

HOW TO TRY IT
1. Open Lumbre and choose English or Spanish.
2. Read what Lumbre saves and click "Accept".
3. Choose "Use a template" and then "Create" to get some habits. A short tour follows; you can skip it.
4. In Today, click a habit to light its fire.
5. The menu, top left, opens every section: Habits, Calendar, Money, Goals, Lists, Album and Settings.

CONSENT (POLICY 10.5.5)
- Lumbre keeps what people note down about their habits, mood, sleep and money. Before saving anything, or copying data from the version from our website, it says so: it is saved only on this computer and nobody else receives it, with a link to the privacy policy.
- Nothing is accepted beforehand. "Leave without saving anything" closes Lumbre without creating its data folder, and it asks again next time.
- Settings > Your data shows when it was accepted, the text again, and how to withdraw it by deleting the data.

GOOD TO KNOW
- Lumbre needs the Microsoft Edge WebView2 Runtime, which comes with Windows 11 and almost every Windows 10. If it is missing, Lumbre says so when it starts.
- It works offline. With internet, it only asks Open-Meteo (open-meteo.com) for the weather of the chosen city.
- Google Calendar is optional and read-only. You do not need it to review the app.
- The landscape is animated. If animations are off in Windows, it stays still on purpose.
- Your data is in %USERPROFILE%\Lumbre. Uninstalling does not delete it, so nobody loses their planner by accident. Settings and the privacy policy say so, and how to delete everything.
- The trophies are for things seen in the landscape. There is nothing to buy or to bet.
- There is a small hidden panel with extra landscape scenes: click the lighthouse three times in a row, or press Ctrl+Shift+F.
```

## Fichas (*Store listings*)

Las capturas son las del README, hechas con la app y con datos inventados. En las dos fichas:

- **Product name:** Lumbre.
- **What's new in this version:** vacío. Microsoft lo pide así en el primer envío; el texto de abajo es para la primera actualización.
- **App tile icon (300 × 300):** `docs/tienda/icono-300.png`.
- **Copyright:** `© 2026 gecasas. MIT licence.`
- **Developed by:** gecasas.
- **Additional system requirements, Minimum:** `Microsoft Edge WebView2 Runtime (included in Windows 11)`.

### English (United States)

**Description**

```
A personal planner that lives on your computer, with a pixel art Málaga living on top. It needs Microsoft Edge WebView2, which comes with Windows 11 and almost every Windows 10.

You light a fire for every habit, and it grows while you look after it. Everything else a day asks for is there too: the calendar, goals, lists, money and how you feel. No account, no subscription and no ads. In English and Spanish.

HABITS
• Yes or no, count, measure or quit: every habit in its own way.
• Rest days and pauses, because life happens. A trip or the flu doesn't put your fire out.
• A habit wheel that shows which part of your life you're neglecting.

THE REST OF YOUR DAY
• A calendar by month and by week. Type "dentist Thu 16:30" and it goes in its place.
• Your Google calendars can sit next to it, read-only.
• Goals step by step, as a list or as a mind map.
• Lists for films, books, places to eat or whatever you like, with the fields you choose.
• Simple money: what comes in, what goes out and what's left until the end of the month.
• Your mood and energy, with a note if you feel like it.

A LANDSCAPE THAT LIVES
The sun and the moon are where they would be in your city right now. If it's raining outside, it rains here. The seasons change, and things happen: a cat on the rooftops, dolphins in the bay and, once in a long while, a dragon. There are 55 trophies for the ones you see.

YOURS, ON YOUR COMPUTER
Your data stays in a folder of your own that you can open whenever you like. There's a backup every day, a second folder for the backups if you want one, and you can export everything. Uninstalling Lumbre doesn't delete your data: Settings explains how to do it.

Four styles and nine colour schemes. Free and open source.

The weather is from Open-Meteo. Lumbre is not affiliated with Google.
```

**Short description**

```
Habits, calendar, goals, lists and money on one screen, with a living pixel art landscape that follows the time, the weather and the season. No account, no ads, and your data stays on your computer.
```

**What's new in this version** (para la primera actualización, no para este envío)

```
Lumbre comes to the Microsoft Store. If you had the version from our website, your data is copied across once you accept, the first time you open this one, and the original isn't touched.
```

**Product features**

```
Habits with fires that grow while you look after them
Rest days and pauses that don't break your streak
Calendar by month and week, with Google Calendar next to it, read-only
Goals step by step, as a list or a mind map
Lists with the fields you choose
Simple income and spending, with a monthly limit
Mood and energy, day by day
A pixel art Málaga with the real sun, moon and weather of your city
55 trophies for what you see in the landscape
Four styles and nine colour schemes
Daily backups, a second backup folder and export
No account, no telemetry, no ads
```

**Search terms**

```
habit tracker
planner
streaks
goals
pixel art
mood
to-do list
```

**Screenshots**, en este orden, de `docs/imagenes/en/`

| Archivo | Caption |
|---|---|
| `hoy.png` | Today: your habits, each with its fire, under a living landscape. |
| `habitos.png` | Your week, your streaks and your best ones so far. |
| `semana.png` | The week, with your Google calendars next to it. |
| `mapa.png` | Goals step by step, in a mind map. |
| `peliculas.png` | Lists with the fields you choose. |
| `rueda.png` | The habit wheel: what you're looking after, and what you're not. |
| `dinero.png` | What comes in, what goes out and what's left. |
| `album.png` | An album of what you've seen in the landscape. |

### Español (España)

**Descripción**

```
Un planificador personal que vive en tu ordenador, con una Málaga de pixel art que vive encima. Necesita Microsoft Edge WebView2, que viene con Windows 11 y con casi todos los Windows 10.

Enciendes un fuego por cada hábito, y crece mientras lo cuidas. Lo demás que pide un día también está: el calendario, los objetivos, las listas, el dinero y cómo te encuentras. Sin cuenta, sin suscripción y sin anuncios. En español y en inglés.

HÁBITOS
• De sí o no, de contar, de medir y de los que quieres dejar: cada uno a su manera.
• Días de margen y pausas, porque la vida pasa. Un viaje o una gripe no te apagan el fuego.
• Una rueda que enseña qué parte de tu vida estás descuidando.

EL RESTO DEL DÍA
• Un calendario por meses y por semanas. Escribe «dentista jue 16:30» y va a su sitio.
• Tus calendarios de Google pueden ir al lado, en solo lectura.
• Objetivos paso a paso, en lista o en mapa mental.
• Listas de películas, libros, sitios para comer o lo que quieras, con los campos que elijas.
• Dinero sencillo: lo que entra, lo que sale y cuánto queda hasta fin de mes.
• Tu ánimo y tu energía, con una nota si te apetece.

UN PAISAJE QUE VIVE
El sol y la luna están donde estarían en tu ciudad en este mismo minuto. Si fuera llueve, aquí llueve. Cambian las estaciones y pasan cosas: un gato por los tejados, delfines en la bahía y, muy de vez en cuando, un dragón. Hay 55 trofeos para los que veas.

TUYO, EN TU ORDENADOR
Tus datos se quedan en una carpeta tuya que puedes abrir cuando quieras. Hay una copia cada día, una segunda carpeta para las copias si la eliges, y puedes exportarlo todo. Desinstalar Lumbre no borra tus datos: en Ajustes se explica cómo hacerlo.

Cuatro estilos y nueve colores. Gratis y de código abierto.

El tiempo es de Open-Meteo. Lumbre no tiene relación con Google.
```

**Descripción corta**

```
Hábitos, calendario, objetivos, listas y dinero en una sola pantalla, con un paisaje vivo de pixel art que sigue la hora, el tiempo y la estación. Sin cuenta, sin anuncios y con tus datos en tu ordenador.
```

**Novedades de esta versión** (para la primera actualización, no para este envío)

```
Lumbre llega a la Microsoft Store. Si tenías la versión de nuestra web, tus datos se copian al aceptar, la primera vez que abres esta, y los originales no se tocan.
```

**Características**

```
Hábitos con fuegos que crecen mientras los cuidas
Días de margen y pausas que no rompen la racha
Calendario por meses y semanas, con Google Calendar al lado, en solo lectura
Objetivos paso a paso, en lista o en mapa mental
Listas con los campos que elijas
Ingresos y gastos sencillos, con un límite al mes
Ánimo y energía, día a día
Una Málaga de pixel art con el sol, la luna y el tiempo reales de tu ciudad
55 trofeos por lo que ves en el paisaje
Cuatro estilos y nueve colores
Copias diarias, una segunda carpeta y exportación
Sin cuenta, sin telemetría y sin anuncios
```

**Términos de búsqueda**

```
hábitos
planificador
rachas
objetivos
pixel art
estado de ánimo
lista de tareas
```

**Capturas**, en este orden, de `docs/imagenes/es/`

| Archivo | Texto |
|---|---|
| `hoy.png` | Hoy: tus hábitos, cada uno con su fuego, bajo un paisaje vivo. |
| `habitos.png` | Tu semana, tus rachas y las mejores hasta ahora. |
| `semana.png` | La semana, con tus calendarios de Google al lado. |
| `mapa.png` | Objetivos paso a paso, en un mapa mental. |
| `peliculas.png` | Listas con los campos que elijas. |
| `rueda.png` | La rueda de hábitos: lo que cuidas y lo que no. |
| `dinero.png` | Lo que entra, lo que sale y lo que queda. |
| `album.png` | Un álbum de lo que has visto en el paisaje. |
