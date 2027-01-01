[English](README.md) · **Español**

# Lumbre

Un planificador personal que vive en tu ordenador, con una Málaga de pixel art que vive encima.

![La bahía de Málaga al atardecer en pixel art: la Catedral, la Alcazaba, Gibralfaro, la Farola y un velero](docs/imagenes/paisaje.png)

<p>
  <a href="https://apps.microsoft.com/detail/9n3x1rptzm0w"><picture><source media="(prefers-color-scheme: dark)" srcset="https://get.microsoft.com/images/es%20light.svg"><img src="https://get.microsoft.com/images/es%20dark.svg" height="56" alt="Consigue Lumbre en la Microsoft Store"></picture></a>&nbsp;&nbsp;&nbsp;
  <a href="https://github.com/gecasas/lumbre/releases/download/v1.0.0/Lumbre-1.0.0-Linux.deb"><img src="docs/imagenes/es/boton-linux.png" height="56" alt="Descargar para Linux"></a>
</p>

Enciendes un fuego por cada hábito, y crece mientras lo cuidas. Lo demás que pide un día también está: el calendario, los objetivos, las listas, el dinero y cómo te encuentras. Sin cuenta, sin suscripción y sin registrarte en ningún sitio. En español y en inglés.

## Hoy

![La pantalla de Hoy: el paisaje al atardecer, la fecha, la hora y el tiempo, y cuatro hábitos, cada uno con su fuego](docs/imagenes/es/hoy.png)

Una pantalla con lo que importa ahora. Marca un hábito, apunta cómo has dormido, mira qué viene y vacía la cabeza en «Cuando pueda». Si ahí escribes «dentista jue 16:30», va al calendario.

### Fuegos en vez de rachas

![Los siete fuegos, de una chispa el primer día a una llama azul en un cuenco dorado a los 365](docs/imagenes/es/fuegos.png)

Si fallas un día, el fuego se apaga. Pero la vida pasa: cada hábito puede tener sus días de margen, y una pausa por un viaje o una gripe lo congela todo. Los hay de sí o no, de contar, de medir y de los que quieres dejar.

![La tabla de hábitos con la semana, la racha de cada uno y la mejor hasta ahora](docs/imagenes/es/habitos.png)

### El calendario, con el de Google al lado

![Una semana del calendario, con eventos de Lumbre y otros marcados con una G que vienen de Google Calendar](docs/imagenes/es/semana.png)

Arrastra en un hueco para añadir algo y tira del borde para alargarlo. Tus calendarios de Google pueden ir al lado, en solo lectura: Lumbre nunca cambia nada allí.

### Objetivos, paso a paso

![Un mapa mental con tres objetivos y sus pasos, algunos ya hechos](docs/imagenes/es/mapa.png)

En lista o en mapa mental. Completa un paso y mira hacia el paisaje.

### Listas para todo lo demás

![Una lista de películas en fichas, con estrellas, comentarios y favoritas](docs/imagenes/es/peliculas.png)

Películas, libros, sitios para comer, ideas de regalo o lo que quieras, con los campos que elijas. Y un botón, «Elige por mí», para cuando nadie se decide.

### La rueda y el dinero

![La rueda de hábitos: un gráfico con un radio por hábito y su porcentaje en los últimos 30 días](docs/imagenes/es/rueda.png)

![La pantalla de Dinero: el balance del mes, el límite, seis meses de ingresos y gastos, y en qué se va](docs/imagenes/es/dinero.png)

La rueda enseña qué parte de tu vida estás descuidando. El dinero es sencillo a propósito: lo que entra, lo que sale y cuánto queda hasta fin de mes.

### Cuatro estilos, nueve colores

![Hoy en los estilos Limpio, Editorial y Táctil, y en Píxel con los colores Gazpacho](docs/imagenes/es/estilos.webp)

Píxel, Limpio, Editorial y Táctil, con cualquiera de los nueve colores. El paisaje es siempre pixel art.

## El paisaje vivo

![Un día entero de verano en ocho segundos: amanece, el sol cruza la bahía, anochece y sale la luna sobre la ciudad encendida](docs/imagenes/un-dia.gif)

El sol y la luna están donde estarían en tu ciudad en este mismo minuto. Si fuera llueve, aquí llueve. En primavera florecen las jacarandas, en verano salen las sombrillas, en otoño alguien vende castañas y en Navidad ponen las luces.

![Cuatro momentos: una mañana de primavera, una noche de feria en agosto, una tarde lluviosa de otoño y una Navidad con nieve](docs/imagenes/estaciones.png)

Y pasan cosas. Un gato por los tejados, un señor que pesca una bota vieja, delfines. Si levantas la vista en el momento justo, puede que veas algo que no se repita en meses:

![Un dragón rojo y largo cruza el atardecer, por delante de la torre de la Catedral](docs/imagenes/dragon.gif)

![Don Chapapote, un monstruo de alquitrán, sale del puerto y un héroe pequeño con una caña de pescar se enfrenta a él. Al doble de velocidad](docs/imagenes/don-chapapote.gif)

Hay 55 trofeos, del bronce al rubí, y el álbum guarda los que has visto tú. Algunos pasan todos los días. Uno solo ocurre unas dos horas, una noche al año.

![El álbum: 38 de 55 trofeos, con el dibujo de cada uno](docs/imagenes/es/album.png)

Dicen que la Farola sabe más de lo que cuenta. Pero solo habla con quien insiste.

## Instalar

### Windows 10 y 11 (64 bits)

[Instala Lumbre desde la Microsoft Store](https://apps.microsoft.com/detail/9n3x1rptzm0w). Es gratis, va firmada por Microsoft y se actualiza sola.

### Linux (Ubuntu 22.04, Debian 12, Mint 21 o posteriores)

Descarga [Lumbre-1.0.0-Linux.deb](https://github.com/gecasas/lumbre/releases/download/v1.0.0/Lumbre-1.0.0-Linux.deb) y, en la misma carpeta:

```sh
sudo apt install ./Lumbre-1.0.0-Linux.deb
```

### Si ya tenías el .exe

1. Cierra Lumbre e instala [la de la Microsoft Store](https://apps.microsoft.com/detail/9n3x1rptzm0w), sin desinstalar la otra.
2. Ábrela, elige el idioma y acepta. Tus datos se copian, y los originales no se tocan.
3. Comprueba que está todo. En Ajustes, vuelve a conectar Google Calendar y a elegir la segunda carpeta de copias, si los usabas: esas dos cosas no se copian.
4. Desinstala la otra.

Desde entonces, usa solo la de la tienda: lo que apuntes en una no llega a la otra.

### Actualizar

En Windows, la Microsoft Store actualiza Lumbre por ti. En Linux, instala la versión nueva encima de la anterior, sin desinstalar nada. En los dos casos tus datos se quedan, y Lumbre hace una copia antes de cambiarlos.

<details>
<summary><b>Otras formas de instalar</b></summary>

<br>

También hay un instalador para Windows, [Lumbre-1.0.0-Windows.exe](https://github.com/gecasas/lumbre/releases/download/v1.0.0/Lumbre-1.0.0-Windows.exe). No va firmado, así que Windows puede avisar o bloquearlo. Si pasa, usa [la Microsoft Store](https://apps.microsoft.com/detail/9n3x1rptzm0w) en vez de desactivar ninguna protección.

No se actualiza solo: cada versión nueva se instala encima de la anterior.

Para comprobar el archivo, compara su SHA-256 con este, que también está en [SHA256SUMS.txt](https://github.com/gecasas/lumbre/releases/download/v1.0.0/SHA256SUMS.txt):

```
cd340ae71ad0a6deda45851b7e9f1b57362a9b66bfa5dba211b569f995fe05bf
```

```powershell
Get-FileHash Lumbre-1.0.0-Windows.exe
```

</details>

## Privacidad

Tus datos están en una base de datos en tu ordenador y en ningún otro sitio. Sin cuentas, sin telemetría y sin anuncios.

| Versión | Dónde están tus datos |
|---|---|
| Microsoft Store | `C:\Users\<tu usuario>\Lumbre` |
| Windows, con el .exe | `%LOCALAPPDATA%\io.github.gecasas.lumbre` |
| Linux | `~/.local/share/io.github.gecasas.lumbre` |

Desinstalar la versión de la Microsoft Store no borra tus datos: si la vuelves a instalar, siguen ahí. La del .exe lo pregunta. Cómo borrarlo todo está en la [política de privacidad](PRIVACIDAD.md#cómo-borrarlo-todo).

Lumbre se conecta a esto y a nada más:

| Adónde | Cuándo | Qué envía |
|---|---|---|
| `api.open-meteo.com` | Para el tiempo de hoy | Las coordenadas de la ciudad, con dos decimales |
| `archive-api.open-meteo.com` | Una vez por cada ciudad nueva, para saber qué es allí frío o calor | Las coordenadas de la ciudad y los cinco últimos años |
| `geocoding-api.open-meteo.com` | Al buscar una ciudad en Ajustes | Lo que escribes |
| `calendar.google.com` | Solo si conectas un calendario | La dirección secreta de ese calendario, para descargarlo |

Los enlaces se abren en tu navegador, y solo al pulsarlos. De sus actualizaciones se encarga la Microsoft Store, no Lumbre. En Windows necesita WebView2, de Microsoft, que casi todos los ordenadores tienen: si falta, la versión de la tienda te dice dónde conseguirlo y el .exe lo descarga.

La dirección secreta de un calendario de Google funciona como una contraseña, así que se guarda en el llavero del sistema y nunca en la base, las copias ni las exportaciones. Lumbre hace una copia cada día y conserva las 14 últimas, también en una segunda carpeta si la eliges. Puedes exportarlo todo en JSON cuando quieras. Las copias y las exportaciones van sin cifrar.

El tiempo es de [Open-Meteo](https://open-meteo.com/), con licencia [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Lumbre lo simplifica y calcula las medias.

## Para desarrolladores

[Tauri 2](https://tauri.app) y Rust, con SQLite, detrás de una interfaz en React 19 y TypeScript. El paisaje es un lienzo dibujado a mano, sin motor de juegos ni archivos de imagen. El código, los comentarios y la documentación interna están en español.

```
src/            la interfaz, una carpeta por tema
  paisaje/      el paisaje: motor, ciudad, sol y luna, y un archivo por evento en sorpresas/
  idioma/       todos los textos que se ven, en español y en inglés
src-tauri/src/  la base de datos, las copias, el llavero y Google Calendar
scripts/        pruebas de la app instalada, capturas y simulaciones
docs/           la especificación, las decisiones y las medidas
```

Hacen falta Node 22, Rust estable y [las dependencias de Tauri](https://tauri.app/start/prerequisites/). Se desarrolla en Kubuntu 26.04.

```sh
npm install
npm run app        # la app, en desarrollo, con su propia carpeta de datos
npm run dev        # solo la interfaz, con datos inventados, en http://localhost:1420
npm run check      # tipos, lint, tests y Rust
npm run compilar   # versión de producción, en src-tauri/target/release/lumbre
```

Algunas decisiones que ha dado gusto tomar:

- **Doce fotogramas por segundo, a propósito.** En WebKit, animar un solo píxel a 12 fps ya gasta un 11,5 % de un núcleo: lo caro es enseñar cada fotograma, no dibujarlo. Por eso todo el paisaje comparte un reloj y un lienzo de unos 430 píxeles de ancho, ampliado un número entero de veces. A 1920 × 1080, la app gasta un 14-15 % de un núcleo, y el paisaje se para con la ventana escondida. Se puede usar en 1,6 segundos. Medido en el portátil donde se desarrolla.
- **240 años simulados para repartir los trofeos.** ¿Cómo de raro es un dragón? Un guion puso a 60 personas inventadas delante del paisaje durante cuatro años cada una, con el tiempo que hizo de verdad en Málaga, hora a hora, de 2022 a 2025. Los resultados están en [docs/TROFEOS.md](docs/TROFEOS.md).
- **Actualizar no puede dejarte a medias.** Antes de tocar la base, Lumbre hace una copia, la abre y la comprueba. Después, todos los cambios entran en una sola transacción, o no entra ninguno. Las pruebas actualizan desde las versiones que la gente ya tenía y comparan fila a fila.
- **Las reglas no saben qué día es.** Las rachas, las puntuaciones y las fechas son funciones puras que reciben la fecha de hoy, así que un test puede visitar cualquier 29 de febrero sin esperarlo.
- **Se miran todas las combinaciones.** Un test comprueba el contraste de las 36 combinaciones de estilo y colores. Un guion abre cada pantalla, pulsa todo lo que encuentra y busca textos cortados, en los dos idiomas.

Cómo se ha hecho y qué queda por comprobar está en [docs/PROGRESO.md](docs/PROGRESO.md). Más órdenes y cómo se hacen los instaladores, en [docs/DESARROLLO.md](docs/DESARROLLO.md). Los cambios, en [CHANGELOG.md](CHANGELOG.md).

## Quién la ha hecho

Ideada y dirigida por Germán Casas, y desarrollada con [Claude Code](https://claude.com/claude-code).

[Licencia MIT](LICENSE). Las fuentes y bibliotecas de otras personas están en [CREDITOS.md](CREDITOS.md), y sus licencias van con la app.
