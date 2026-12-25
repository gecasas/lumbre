#!/bin/sh
# Abre una versión guardada con datos inventados, en `.prueba/`. Los tuyos ni se leen.
#   npm run prueba -- bienvenida  sin nada guardado, como la primera vez; empieza de cero cada vez
#   npm run prueba            la fase 6A; lo que cambies se queda para la próxima vez
#   npm run prueba -- 5       la fase 5
#   npm run prueba -- fuegos  la fase 5, con hábitos a un día de cada fuego nuevo; empieza de cero cada vez
#   npm run prueba -- 3       la fase 3
#   npm run prueba -- 6a nuevo  otra vez con los datos del principio
raiz=$(cd "$(dirname "$0")/.." && pwd)
if [ "$1" = bienvenida ]; then
  app="$raiz/ejecutables/lumbre-bienvenida"
  datos="$raiz/.prueba/bienvenida"
  [ -x "$app" ] || { echo "Falta $app."; exit 1; }
  # Lo de la vez anterior se aparta, no se borra.
  if [ -d "$datos" ]; then mv "$datos" "$datos-$(date +%Y%m%d-%H%M%S)" || exit 1; fi
  mkdir -p "$datos"
  XDG_DATA_HOME="$datos/sistema" LUMBRE_DATOS="$datos" exec "$app"
fi
fase=${1:-6a}
niveles=
if [ "$fase" = fuegos ]; then fase=5 niveles=niveles; set -- 5 nuevo; fi
case $fase in
  3) version=3 ;;
  4|5|6a) version=6 ;;
  *) echo 'Solo hay fases 3, 4, 5 y 6a.'; exit 1 ;;
esac
app="$raiz/ejecutables/lumbre-fase-$fase"
datos="$raiz/.prueba/fase-$fase${niveles:+-fuegos}"
[ -x "$app" ] || { echo "Falta $app."; exit 1; }
# Lo anterior se aparta, no se borra.
if [ "$2" = nuevo ] && [ -d "$datos" ]; then mv "$datos" "$datos-$(date +%Y%m%d-%H%M%S)"; fi
[ -f "$datos/lumbre.db" ] || python3 "$raiz/scripts/datos_de_prueba.py" "$datos" "$version" $niveles || exit 1
# También lo que guarda WebKit aparte de la base, para no tocar la carpeta de la app de diario.
XDG_DATA_HOME="$datos/sistema" LUMBRE_DATOS="$datos" exec "$app"
