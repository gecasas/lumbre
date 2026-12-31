#!/bin/sh
# La versión de la tienda, compilada para Linux, junto a una versión publicada: sh scripts/limites.sh sh scripts/tienda/completa.sh
#   completa.sh programa-de-la-tienda programa-de-la-web versión-de-la-web carpeta-vacía
# Todo pasa en la carpeta que se le da, con su propia pantalla, y sin llavero ni bus: ni la sesión ni los datos de quien
# lo ejecuta se tocan. Necesita Xvfb y WebKitWebDriver en el PATH.
set -e
tienda=$(realpath "$1"); web=$(realpath "$2"); version=$3; sitio=$(realpath -m "$4")
aqui=$(cd "$(dirname "$0")" && pwd)
[ ! -e "$sitio" ] || { echo "Ya existe $sitio."; exit 1; }
mkdir -p "$sitio/casa" "$sitio/bin" "$sitio/tmp" && mkdir -m 700 "$sitio/ejecucion"
printf '#!/bin/sh\necho "$@" >> "%s/abierto.txt"\n' "$sitio" > "$sitio/bin/xdg-open"
chmod +x "$sitio/bin/xdg-open"
: > "$sitio/abierto.txt"
export PATH="$sitio/bin:$PATH" HOME="$sitio/casa" XDG_RUNTIME_DIR="$sitio/ejecucion" XDG_OPEN="$sitio/abierto.txt" TMPDIR="$sitio/tmp"
export XDG_DATA_HOME="$sitio/casa/datos" XDG_CONFIG_HOME="$sitio/casa/config" XDG_CACHE_HOME="$sitio/casa/cache"
export DBUS_SESSION_BUS_ADDRESS="unix:path=$sitio/no-hay-bus" NO_AT_BRIDGE=1 LANG=es_ES.UTF-8 LC_ALL=es_ES.UTF-8 LANGUAGE=es
unset WAYLAND_DISPLAY XAUTHORITY
numero=${PANTALLA:-97}
Xvfb ":$numero" -screen 0 1440x900x24 -nolisten tcp > /dev/null 2>&1 & pantalla=$!
trap 'kill $pantalla 2> /dev/null' EXIT INT TERM
export DISPLAY=":$numero"
sleep 1
export VIEJA="$version" VIEJOS="$sitio/web" NUEVOS="$sitio/tienda" SEGUNDA="$sitio/segunda"
mal=0
fase() { node --no-warnings "$aqui/completa.mjs" "$1" "$sitio/capturas" || mal=1; }
echo "== desde la $version"
LUMBRE_APP="$web" LUMBRE_DATOS="$VIEJOS" fase vieja
export LUMBRE_APP="$tienda" LUMBRE_DATOS="$NUEVOS" LUMBRE_VIEJA="$VIEJOS"
fase permiso
fase mudanza
[ "$version" != 1.0.0 ] || fase juntas
fase ajustes
# Como al desinstalar la otra y pedir que borre sus datos.
rm -rf "$VIEJOS"
fase sigue
# Como quien retira el permiso.
rm -rf "$NUEVOS"
fase retirar
exit $mal
