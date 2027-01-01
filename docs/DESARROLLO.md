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

## Publicar una versión nueva

La de Windows se instala desde la [Microsoft Store](https://apps.microsoft.com/detail/9n3x1rptzm0w); en GitHub van el `.deb` y el `.exe` sin firmar. Las dos salen del mismo commit y con el mismo número. Enviar a la tienda y publicar en GitHub lo hace Germán.

**1. Preparar**

- Subir la versión en `package.json` y `src-tauri/Cargo.toml`, con sus dos archivos de bloqueo, y escribir los cambios en `CHANGELOG.md`.
- Poner al día los LEEME de `docs/instaladores/`. Los de la 1.0.0 son de antes de la tienda: el de Windows tiene que recomendarla en vez de explicar cómo saltarse el aviso.
- Probar la actualización desde la versión anterior. `V051` y `V060` dejan de servir el 1 de enero de 2027, cuando caducan sus archivos en Actions: el flujo tiene que bajar la 1.0.0 con `gh release download v1.0.0`, como ya hacen las pruebas de la tienda con `vieja: 1.0.0`. **Sin esto, `que=todo` y `que=tienda` fallarán en esas pruebas.**
- `npm run check` en verde, en `main` y subido.

**2. Hacer los archivos**

```sh
gh workflow run instaladores.yml -f que=todo     # el .exe y el .deb, con sus pruebas
gh workflow run instaladores.yml -f que=tienda   # el .msix, con las suyas
gh run download EJECUCIÓN -n windows -n linux    # y de la otra ejecución, `-n tienda`
```

Se publican los archivos probados, sin volver a compilar. Anotar las ejecuciones, el commit y los SHA-256 en `PROGRESO.md`.

**3. La tienda, primero,** porque Microsoft la revisa antes de publicarla

- En Partner Center, en Lumbre, empezar una actualización y cambiar el paquete por `Lumbre-X.Y.Z-Tienda.msix`, sin firmar. Su versión es `X.Y.Z.0` y tiene que ser mayor que la publicada.
- Rellenar «What's new in this version» en los dos idiomas y revisar las notas para quien la revise. Los textos se guardan antes en [`tienda/FICHA.md`](tienda/FICHA.md), con el SHA-256 nuevo.
- Dejar puesto que no se publique hasta pulsar *Publish now*, para sacarla a la vez que la de GitHub.
- Ya publicada, la tienda la actualiza en los ordenadores que la tienen.

**4. GitHub**

- Nombres de siempre: `Lumbre-X.Y.Z-Windows.exe`, `Lumbre-X.Y.Z-Linux.deb`, los cuatro LEEME y `SHA256SUMS.txt`.
- Hacer un borrador en el commit del que salieron los archivos. La etiqueta la crea GitHub al publicarlo:

```sh
gh release create vX.Y.Z --draft --target COMMIT --title "Lumbre X.Y.Z" --notes-file notas.md ARCHIVOS
```

- En las notas, la tienda arriba como opción recomendada para Windows y el aviso del `.exe` en una línea.
- Al publicarlo, cambiar en los dos README los enlaces del `.deb`, del `.exe` y de `SHA256SUMS.txt`, los nombres de los archivos y la suma. El enlace de la tienda es siempre el mismo.

## Imágenes del README

Las hace la app compilada con `npm run compilar:medir`, con datos inventados: `scripts/imagenes/datos.py` crea la base, `hacer.mjs` hace las capturas y `preparar.py` las deja listas.

La insignia de la Microsoft Store es la oficial y se enlaza desde `get.microsoft.com`, como indica [Microsoft para GitHub](https://github.com/microsoft/app-store-badge#html-only): no se copia ni se retoca. La oscura va sobre fondo claro y la clara sobre fondo oscuro.
