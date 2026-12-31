#!/bin/bash
# En un sistema recién puesto y como administrador. Actualiza la versión anterior con datos inventados y comprueba
# que no falta ni cambia nada, prueba una migración que falla, desinstala y estrena la nueva desde cero.
#   probar-deb.sh anterior.deb nueva.deb version capturas versión-anterior
set -euo pipefail
[ "${GITHUB_ACTIONS:-}" = true ] || { echo 'Solo en GitHub Actions: instala y quita programas.'; exit 1; }
anterior=$(realpath "$1") nueva=$(realpath "$2") version=$3 capturas=$4 vieja=$5
aqui=$(cd "$(dirname "$0")" && pwd)
export DEBIAN_FRONTEND=noninteractive
. /etc/os-release
echo "== $PRETTY_NAME"
apt-get update -qq
revisar() {
  if ldd /usr/bin/lumbre | grep 'not found'; then echo 'FALTAN BIBLIOTECAS'; exit 1; fi
  command -v xdg-open > /dev/null
  dpkg-query -W -f '${Package} ${Version}\n' lumbre 'libwebkit2gtk-4.1-0*' 'libc6' 2>/dev/null | sort -u
}
# Primero solo Lumbre: así se ve si declara todo lo que necesita.
apt-get install -y -qq --no-install-recommends "$anterior" > /dev/null
revisar
[ "$(dpkg-query -W -f '${Version}' lumbre)" = "$vieja" ]
apt-get install -y -qq --no-install-recommends xvfb dbus-x11 desktop-file-utils xauth > /dev/null
apt-get install -y -qq --no-install-recommends webkit2gtk-driver > /dev/null || apt-get install -y -qq --no-install-recommends webkitgtk-webdriver > /dev/null

useradd -m prueba; useradd -m otro
chmod 755 /home/prueba # Lo peor que puede pasar: una carpeta personal abierta a todos.
mkdir -p "$capturas"; chmod 777 "$capturas"
node=$(command -v node)
# La herramienta de WebKit 2.50 se cuelga al hacer la captura del tercer paso del tour. La app no: se comprobó sin ella.
sin=
case $(dpkg-query -W -f '${Version}' libwebkit2gtk-4.1-0) in 2.50.*) sin=si ;; esac
probar() { # fase [usuario] [variable=valor]
  local fase=$1 usuario=${2:-prueba}; shift; shift || true
  runuser -u "$usuario" -- env HOME="/home/$usuario" LANG="${lengua:-C.UTF-8}" TZ=Europe/Madrid GITHUB_ACTIONS=true SIN_CAPTURAS=$sin VERSION="$version" VIEJA="$vieja" LLAVERO="${llavero:-}" WEBKIT_DISABLE_DMABUF_RENDERER=1 "$@" \
    dbus-run-session -- bash -c '[ -z "$LLAVERO" ] || echo clave | gnome-keyring-daemon --unlock --components=secrets > /dev/null; exec "$@"' _ \
    xvfb-run -a -s '-screen 0 1440x900x24' "$node" --no-warnings "$aqui/probar.mjs" "$fase" "$capturas"
  chmod -R a+rwX "$capturas" # Cada fase puede ser de otro usuario.
}
datos=/home/prueba/.local/share/io.github.gecasas.lumbre
accesos() { { dpkg -L lumbre | grep "\.desktop$"; find /usr/share/applications /home/prueba -name "*umbre*.desktop"; } | sort -u; }

probar vieja
cp -a "$datos" /home/prueba/antigua
probar abierta & abierta=$!
for _ in $(seq 60); do [ -e "$capturas/abierta.txt" ] && break; sleep 1; done
apt-get install -y -qq --no-install-recommends "$nueva" > /dev/null
wait $abierta
[ "$(dpkg-query -W -f '${Version}' lumbre)" = "$version" ]
revisar
[ "$(accesos | wc -l)" = 1 ] || { echo 'HAY ACCESOS DE MÁS'; accesos; exit 1; }
acceso=$(accesos)
desktop-file-validate "$acceso"; cat "$acceso"
[ "$(dpkg -L lumbre | grep -c '/apps/lumbre.png$')" -ge 8 ] || { echo 'FALTAN ICONOS'; exit 1; }
for a in copyright THIRD-PARTY-LICENSES.txt; do [ -s "/usr/share/doc/lumbre/$a" ] || { echo "FALTA $a"; exit 1; }; done
probar actualizada
probar otra-vez

# La base de antes con una tabla que estorba a la migración: tiene que avisar y no tocarla.
"$node" --no-warnings -e "new (require('node:sqlite').DatabaseSync)('/home/prueba/antigua/lumbre.db').exec('CREATE TABLE lista (x)')"
cp -a /home/prueba/antigua/lumbre.db /home/prueba/antigua/original.db
probar sin-migrar prueba LUMBRE_DATOS=/home/prueba/antigua

ls -la "$datos"
if runuser -u otro -- ls "$datos" 2> /dev/null; then echo 'OTRO USUARIO PUEDE LEER LOS DATOS'; exit 1; fi
echo 'bien  otro usuario no puede leer los datos'
antes=$(sha256sum "$datos/lumbre.db")
apt-get purge -y -qq lumbre > /dev/null
[ ! -e /usr/bin/lumbre ] && [ "$(sha256sum "$datos/lumbre.db")" = "$antes" ]
echo 'bien  desinstalar quita el programa y deja los datos'

apt-get install -y -qq --no-install-recommends "$nueva" > /dev/null
probar otra-vez
# Los sistemas mínimos vienen sin idiomas; uno de verdad tiene hecho el suyo.
apt-get install -y -qq --no-install-recommends locales > /dev/null
for l in es_ES en_GB; do localedef -i $l -f UTF-8 $l.UTF-8 || true; done
for idioma in es en; do
  useradd -m "estreno-$idioma"
  [ $idioma = es ] && lengua=es_ES.UTF-8 || lengua=en_GB.UTF-8
  probar primera "estreno-$idioma" IDIOMA=$idioma SISTEMA=$idioma
  probar segunda "estreno-$idioma" IDIOMA=$idioma
done

# Listas, enlaces, calendario inventado, llavero y segunda carpeta. El navegador es de mentira: apunta lo que le piden.
apt-get install -y -qq --no-install-recommends gnome-keyring > /dev/null
useradd -m novedades
mkdir -p /opt/mentira; printf '#!/bin/sh\necho "$1" >> /tmp/xdg-open.txt\n' > /opt/mentira/xdg-open; chmod 755 /opt/mentira/xdg-open
llavero=si
for f in novedades novedades-despues; do probar $f novedades LUMBRE_DATOS=/home/novedades/datos PATH="/opt/mentira:$PATH"; done
echo "== $PRETTY_NAME: todo bien"
