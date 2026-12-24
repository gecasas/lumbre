# Lumbre

Planificador personal de escritorio para un solo usuario. Funciona en local, sin cuentas ni telemetría.

## Estado

En desarrollo, **fase 5 de 6** cerrada. Funcionan Hoy, Calendario, Hábitos, Dinero, Objetivos, Álbum y Ajustes, con los datos en SQLite, copias diarias y exportación en JSON. Faltan los estilos y Google Calendar (fase 6).

## Datos

La app guarda todo en `~/.local/share/io.github.gecasas.lumbre/`. El desarrollo y la medición usan carpetas aparte, acabadas en `.desarrollo` y `.medicion`. Las 14 últimas copias diarias están en `copias/`, en el mismo disco: para protegerse de una avería hay que exportar a otro sitio.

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
npm run prueba     # la última fase, con datos inventados (-- fuegos: a un día de cada fuego nuevo)
```

## Probar

```
npm run check      # tipos, lint, tests y Rust
npm test           # solo los tests
```

Recursos externos y licencias en [CREDITOS.md](CREDITOS.md).
