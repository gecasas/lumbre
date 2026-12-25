# Lumbre

Planificador personal de escritorio para un solo usuario. Funciona en local, sin cuentas ni telemetría.

## Estado

En desarrollo, **fase 6A** cerrada. Funcionan Hoy, Calendario, Hábitos, Dinero, Objetivos, Álbum y Ajustes, con los datos en SQLite, copias diarias y exportación en JSON. Tiene cuatro estilos y nueve colores. Faltan Google Calendar y una segunda carpeta de copias (fase 6B).

## Datos

La app guarda todo en `~/.local/share/io.github.gecasas.lumbre/`; en Windows, en `%LOCALAPPDATA%\io.github.gecasas.lumbre`. El desarrollo y la medición usan carpetas aparte, acabadas en `.desarrollo` y `.medicion`. Las 14 últimas copias diarias están en `copias/`, en el mismo disco: para protegerse de una avería hay que exportar a otro sitio.

El detalle está en [docs/PROGRESO.md](docs/PROGRESO.md) y lo decidido, en [docs/ESPECIFICACION.md](docs/ESPECIFICACION.md).

## Instalar

Se desarrolla y prueba en Kubuntu 26.04. Hacen falta Node 22, Rust estable y las dependencias de Tauri:

```
sudo apt install build-essential curl wget file libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev libwebkit2gtk-4.1-dev
```

Después, en la carpeta del proyecto:

```
npm install
```

Eso activa también el hook que pasa las comprobaciones antes de cada commit.

## Arrancar

```
npm run app        # la app, en modo desarrollo
npm run dev        # solo la web, en http://localhost:1420
npm run compilar   # versión de producción: src-tauri/target/release/lumbre
npm run instalar   # la pone como app de diario, desde main, con acceso en el menú y en el escritorio
npm run prueba -- bienvenida  # vacía, como la primera vez que se abre
npm run prueba     # la última fase, con datos inventados (-- fuegos: la fase 5, a un día de cada fuego nuevo)
```

## Probar

```
npm run check      # tipos, lint, tests y Rust
npm test           # solo los tests
```

## Instaladores

Un `.exe` para Windows 10 y 11 y un `.deb` para Ubuntu 22.04, Debian 12 y posteriores. Los hace y los prueba GitHub Actions, solo cuando se le pide, y no publica nada:

```
gh workflow run instaladores.yml -f que=todo   # o windows, linux, probar-windows y probar-linux (estas, con `-f de=EJECUCIÓN`)
gh run watch                                   # unos 15 minutos
gh run download -n windows -n linux            # se guardan 7 días
```

Las pruebas actualizan desde la versión que tiene la gente: `ANTERIOR`, en el flujo, dice qué ejecución la hizo.

La versión está en `package.json` y en `src-tauri/Cargo.toml`, y tiene que ser la misma. Los LEEME que los acompañan están en `docs/instaladores/`.

Recursos externos y licencias en [CREDITOS.md](CREDITOS.md).
