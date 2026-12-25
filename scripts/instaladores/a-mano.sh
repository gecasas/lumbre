#!/bin/bash
# El tour sin WebKitWebDriver: la app a secas en una pantalla virtual, con el ratón de X. Se mira en las capturas.
#   a-mano.sh lumbre.deb capturas
set -euo pipefail
[ "${GITHUB_ACTIONS:-}" = true ] || { echo 'Solo en GitHub Actions.'; exit 1; }
export DEBIAN_FRONTEND=noninteractive
apt-get update -qq
apt-get install -y -qq --no-install-recommends "$(realpath "$1")" xvfb xauth dbus-x11 xdotool imagemagick procps > /dev/null 2>&1
useradd -m amano
mkdir -p "$2"; chmod 777 "$2"
cat > /tmp/a-mano <<'F'
cd "$1"
lumbre > /dev/null 2>&1 &
sleep 8
pulsar() { xdotool mousemove "$1" "$2"; sleep 0.2; xdotool click 1; sleep 2; }
foto() { import -window root "$1.png"; }
foto 0; pulsar 390 580; foto 1
xdotool key Return; sleep 2; foto 2
# Siempre con el ratón, en el centro de «Siguiente».
i=3
for y in 569 578 657 704 554 281 267; do pulsar 385 $y; foto $i; i=$((i + 1)); done
ps -eo pcpu,etimes,comm --sort=-pcpu | head -5
F
runuser -u amano -- env HOME=/home/amano TZ=Europe/Madrid dbus-run-session -- xvfb-run -a -s '-screen 0 1280x820x24' bash /tmp/a-mano "$(realpath "$2")"
