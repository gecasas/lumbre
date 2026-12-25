#!/bin/sh
# Antes de poner la versión nueva se cierra la que esté abierta: si no, seguiría la vieja en pantalla y la nueva
# diría que ya hay otra. Cada cambio ya está guardado, así que no se pierde nada. Solo la de este paquete, por su
# ruta: puede haber otros programas con el mismo nombre. Nada de esto puede impedir la instalación.
abiertas() {
  for p in /proc/[0-9]*; do
    [ "$(readlink "$p/exe" 2> /dev/null)" = /usr/bin/lumbre ] && echo "${p#/proc/}"
  done
}
if [ "$1" = upgrade ]; then
  for p in $(abiertas); do kill "$p" 2> /dev/null; done
  n=0
  while [ -n "$(abiertas)" ] && [ $n -lt 10 ]; do sleep 0.5; n=$((n + 1)); done
fi
exit 0
