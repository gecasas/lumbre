# Desarrollo

Lo básico está en el [README](../README.es.md). Aquí, lo demás.

## Preparar el equipo

Node 22, Rust estable y, en Ubuntu:

```sh
sudo apt install build-essential curl wget file libxdo-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev libwebkit2gtk-4.1-dev
npm install
```

`npm install` activa también el hook que pasa `npm run check` antes de cada commit.

## Datos

La app los guarda en `~/.local/share/io.github.gecasas.lumbre/`; en Windows, en `%LOCALAPPDATA%\io.github.gecasas.lumbre`. El desarrollo y la medición usan carpetas aparte, acabadas en `.desarrollo` y `.medicion`. La de la Microsoft Store, en `C:\Users\<usuario>\Lumbre`. Con `LUMBRE_DATOS=/ruta` se usa otra.

## Órdenes

```sh
npm run prueba                # la app con datos inventados
npm run prueba -- bienvenida  # vacía, como la primera vez que se abre
npm run prueba -- google      # con calendarios inventados y un servidor local que hace de Google
npm run cortes                # busca textos cortados en todas las pantallas; necesita Chromium
npm run licencias             # rehace el archivo con las licencias de terceros
npm run instalar              # compila y la pone como app de diario, desde main
```

## Instaladores

Un `.exe` para Windows 10 y 11 y un `.deb` para Ubuntu 22.04, Debian 12 y posteriores. Los hace y los prueba GitHub Actions, solo cuando se le pide, y no publica nada:

```sh
gh workflow run instaladores.yml -f que=todo   # o windows, linux, probar-windows y probar-linux (estas, con `-f de=EJECUCIÓN`)
gh run watch
gh run download -n windows -n linux
```

La versión está en `package.json` y en `src-tauri/Cargo.toml`, y tiene que ser la misma. Los LEEME que los acompañan están en `docs/instaladores/`.

Las pruebas actualizan desde las versiones que tiene la gente. `V051` y `V060`, en el flujo, dicen qué ejecución las hizo.

## Microsoft Store

El paquete lo hace [winapp CLI](https://github.com/microsoft/winappcli) con `src-tauri/tienda/`: el manifiesto, con la identidad de Partner Center, los nombres en cada idioma y los iconos. Va sin firmar. Para probarlo se firma en la propia máquina de Actions con un certificado de usar y tirar que no sale de ella.

```sh
npm run compilar:tienda                             # la app de la tienda, en Linux, para probarla
gh workflow run instaladores.yml -f que=tienda      # el paquete y todas sus pruebas; `probar-tienda`, solo las pruebas, con `-f de=EJECUCIÓN`
gh run download -n tienda
```

- `scripts/tienda/completa.sh` prueba en Linux el paso desde una versión de la web, con carpetas y pantalla propias. `completa.ps1` hace lo mismo en Windows con el paquete instalado, y además desinstala, vuelve a instalar y pasa el kit de certificación.
- El permiso que se pide antes de guardar está en `src/bienvenida/interfaz/Permiso.tsx`. Si cambia lo que dice, sube `TEXTO` en `src-tauri/src/datos/permiso.rs`, y cambia también la política de privacidad y las notas de la ficha.
- `LUMBRE_VIEJA=/ruta` dice dónde están los datos de la otra versión. Solo vale con `LUMBRE_DATOS`.
- Lo que se pega en Partner Center está en [`tienda/FICHA.md`](tienda/FICHA.md). La política de privacidad es [`PRIVACIDAD.md`](../PRIVACIDAD.md).

## Imágenes del README

Las hace la app compilada con `npm run compilar:medir`, con datos inventados: `scripts/imagenes/datos.py` crea la base, `hacer.mjs` hace las capturas y `preparar.py` las deja listas.
