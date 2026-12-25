#!/bin/bash
# En un sistema recién puesto y como administrador: instala la versión anterior, usa la app como un usuario normal,
# actualiza, desinstala y comprueba que los datos siguen.
#   probar-deb.sh anterior.deb nueva.deb version capturas
set -euo pipefail
[ "${GITHUB_ACTIONS:-}" = true ] || { echo 'Solo en GitHub Actions: instala y quita programas.'; exit 1; }
anterior=$(realpath "$1") nueva=$(realpath "$2") version=$3 capturas=$4
aqui=$(cd "$(dirname "$0")" && pwd)
export DEBIAN_FRONTEND=noninteractive
. /etc/os-release
echo "== $PRETTY_NAME"
apt-get update -qq
# Primero solo Lumbre: así se ve si declara todo lo que necesita.
apt-get install -y -qq --no-install-recommends "$anterior" > /dev/null
if ldd /usr/bin/lumbre | grep 'not found'; then echo 'FALTAN BIBLIOTECAS'; exit 1; fi
command -v xdg-open > /dev/null
dpkg-query -W -f '${Package} ${Version}\n' lumbre 'libwebkit2gtk-4.1-0*' 'libc6' 2>/dev/null | sort -u
apt-get install -y -qq --no-install-recommends xvfb dbus-x11 desktop-file-utils xauth > /dev/null
apt-get install -y -qq --no-install-recommends webkit2gtk-driver > /dev/null || apt-get install -y -qq --no-install-recommends webkitgtk-webdriver > /dev/null
acceso=$(dpkg -L lumbre | grep '\.desktop$')
desktop-file-validate "$acceso"; cat "$acceso"
[ "$(dpkg -L lumbre | grep -c '/apps/lumbre.png$')" -ge 8 ] || { echo 'FALTAN ICONOS'; exit 1; }

useradd -m prueba; useradd -m otro
chmod 755 /home/prueba # Lo peor que puede pasar: una carpeta personal abierta a todos.
mkdir -p "$capturas"; chmod 777 "$capturas"
node=$(command -v node)
# La herramienta de WebKit 2.50 se cuelga al segundo clic del tour: ahí se recorre con el teclado. Con el ratón
# de verdad funciona, y se comprobó aparte.
tour=raton
case $(dpkg-query -W -f '${Version}' libwebkit2gtk-4.1-0) in 2.50.*) tour=teclado ;; esac
probar() {
  runuser -u prueba -- env HOME=/home/prueba LANG=C.UTF-8 TZ=Europe/Madrid GITHUB_ACTIONS=true TOUR=$tour VERSION="$version" WEBKIT_DISABLE_DMABUF_RENDERER=1 \
    dbus-run-session -- xvfb-run -a -s '-screen 0 1440x900x24' "$node" "$aqui/probar.mjs" "$1" "$capturas"
}
probar primera
probar segunda
apt-get install -y -qq --no-install-recommends "$nueva" > /dev/null
[ "$(dpkg-query -W -f '${Version}' lumbre)" = "$version" ]
probar actualizada

datos=/home/prueba/.local/share/io.github.gecasas.lumbre
ls -la "$datos"
if runuser -u otro -- ls "$datos" 2> /dev/null; then echo 'OTRO USUARIO PUEDE LEER LOS DATOS'; exit 1; fi
echo 'bien  otro usuario no puede leer los datos'
antes=$(sha256sum "$datos/lumbre.db")
apt-get purge -y -qq lumbre > /dev/null
[ ! -e /usr/bin/lumbre ] && [ "$(sha256sum "$datos/lumbre.db")" = "$antes" ]
echo 'bien  desinstalar quita el programa y deja los datos'
apt-get install -y -qq --no-install-recommends "$nueva" > /dev/null
probar segunda
