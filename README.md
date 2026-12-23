# Lumbre

Planificador personal de escritorio para un solo usuario. Funciona en local, sin cuentas ni telemetría.

## Estado

En desarrollo, **fase 1 de 6**: cimientos y prueba de fluidez. Todavía no guarda nada.

Ya existe:

- Menú lateral con las seis secciones, vacías por ahora.
- Hoy, con fecha, hora y un paisaje de Málaga en pixel art con composición básica. El cielo, el sol y la luna siguen la hora real.
- Panel de desarrollo para forzar hora, fecha y lluvia.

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
```

## Probar

```
npm run check      # tipos, lint, tests y Rust
npm test           # solo los tests
```

Recursos externos y licencias en [CREDITOS.md](CREDITOS.md).
