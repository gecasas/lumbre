#!/bin/sh
# Ejecuta algo pesado con un tope de memoria y de procesos, y de uno en uno. Si se desboca, cae eso y no el ordenador.
#   limites.sh orden…            espera a que acabe lo pesado que haya en marcha
#   limites.sh --junto orden…    sin esperar: para la app abierta, que puede estar así horas
# Donde no hay sesión de systemd (GitHub, Windows), se ejecuta tal cual.
junto=; [ "$1" != --junto ] || { junto=si; shift; }
# Dentro de otra orden que ya los tiene.
[ -z "$LUMBRE_CON_LIMITES" ] || exec "$@"
export LUMBRE_CON_LIMITES=si
if [ -z "$junto" ] && [ -n "$XDG_RUNTIME_DIR" ] && command -v flock > /dev/null; then
  exec 9> "$XDG_RUNTIME_DIR/lumbre-pesado.lock"
  flock -n 9 || { echo 'Hay otra tarea pesada de Lumbre en marcha. Espero a que acabe.' >&2; flock 9; }
fi
if command -v systemd-run > /dev/null && systemd-run --user --scope -q true 2> /dev/null; then
  exec systemd-run --user --scope -q -p MemoryMax="${LUMBRE_MEMORIA:-6G}" -p MemorySwapMax=0 -p TasksMax="${LUMBRE_TAREAS:-1000}" -- "$@"
fi
exec "$@"
