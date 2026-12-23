#!/bin/sh
# Abre una versión guardada con datos inventados, en `.prueba/`. Los tuyos ni se leen.
#   npm run prueba            la fase 4; lo que cambies se queda para la próxima vez
#   npm run prueba -- 3       la fase 3
#   npm run prueba -- 4 nuevo otra vez con los datos del principio
raiz=$(cd "$(dirname "$0")/.." && pwd)
fase=${1:-4}
case $fase in
  3) version=3 ;;
  4) version=6 ;;
  *) echo 'Solo hay fase 3 y fase 4.'; exit 1 ;;
esac
app="$raiz/ejecutables/lumbre-fase-$fase"
datos="$raiz/.prueba/fase-$fase"
[ -x "$app" ] || { echo "Falta $app."; exit 1; }
# Lo anterior se aparta, no se borra.
if [ "$2" = nuevo ] && [ -d "$datos" ]; then mv "$datos" "$datos-$(date +%Y%m%d-%H%M%S)"; fi
[ -f "$datos/lumbre.db" ] || python3 "$raiz/scripts/datos_de_prueba.py" "$datos" "$version" || exit 1
LUMBRE_DATOS="$datos" exec "$app"
