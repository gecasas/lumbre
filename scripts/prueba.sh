#!/bin/sh
# Abre una versión guardada con datos inventados, en `.prueba/`. Los tuyos ni se leen.
#   npm run prueba -- bienvenida  sin nada guardado, como la primera vez; empieza de cero cada vez
#   npm run prueba -- ingles     lo mismo, como si el sistema estuviera en inglés; `espanol`, en español
#   npm run prueba            las Listas; lo que cambies se queda para la próxima vez
#   npm run prueba -- google  Google Calendar con calendarios inventados: dice qué enlaces pegar
#   npm run prueba -- google-mio  lo mismo, para conectar un calendario tuyo; en el llavero, con otro nombre que la app de diario
#   npm run prueba -- trofeos  los cinco avisos seguidos y un álbum a medias; empieza de cero cada vez
#   npm run prueba -- album    el álbum completo; empieza de cero cada vez
#   npm run prueba -- mil     las Listas, con una de 1.000 películas
#   npm run prueba -- 6a      la fase 6A, como estaba antes de las Listas
#   npm run prueba -- 5       la fase 5
#   npm run prueba -- fuegos  la fase 5, con hábitos a un día de cada fuego nuevo; empieza de cero cada vez
#   npm run prueba -- 3       la fase 3
#   npm run prueba -- listas nuevo  otra vez con los datos del principio
raiz=$(cd "$(dirname "$0")/.." && pwd)
if [ "$1" = bienvenida ] || [ "$1" = ingles ] || [ "$1" = espanol ]; then
  app="$raiz/ejecutables/lumbre-bienvenida"
  datos="$raiz/.prueba/$1"
  # El idioma del sistema, solo para esta ventana: es el que se propone.
  case $1 in
    ingles) app="$raiz/ejecutables/lumbre-ingles" LANG=en_GB.UTF-8 LANGUAGE=en LC_ALL=en_GB.UTF-8 ;;
    espanol) app="$raiz/ejecutables/lumbre-ingles" LANG=es_ES.UTF-8 LANGUAGE=es LC_ALL=es_ES.UTF-8 ;;
  esac
  [ "$1" = bienvenida ] || export LANG LANGUAGE LC_ALL
  [ -x "$app" ] || { echo "Falta $app."; exit 1; }
  # Lo de la vez anterior se aparta, no se borra.
  if [ -d "$datos" ]; then mv "$datos" "$datos-$(date +%Y%m%d-%H%M%S)" || exit 1; fi
  mkdir -p "$datos"
  XDG_DATA_HOME="$datos/sistema" LUMBRE_DATOS="$datos" exec "$app"
fi
fase=${1:-listas}
niveles=
if [ "$fase" = fuegos ]; then fase=5 niveles=niveles; set -- 5 nuevo; fi
if [ "$fase" = mil ]; then fase=listas niveles=mil; fi
case $fase in trofeos|album) niveles=$fase; fase=trofeos; set -- trofeos nuevo ;; esac
case $fase in
  3) version=3 ;;
  4|5|6a) version=6 ;;
  listas|trofeos) version=8 ;;
  google|google-mio) version=9 ;;
  *) echo 'Solo hay google, google-mio, trofeos, album, listas, mil, 3, 4, 5, 6a, fuegos, bienvenida, ingles y espanol.'; exit 1 ;;
esac
app="$raiz/ejecutables/lumbre-fase-$fase"
case $fase in listas|trofeos) app="$raiz/ejecutables/lumbre-$fase" ;; esac
case $fase in google*) app="$raiz/ejecutables/lumbre-google" ;; esac
case $niveles in
  niveles) datos="$raiz/.prueba/fase-$fase-fuegos" ;;
  *) datos="$raiz/.prueba/fase-$fase${niveles:+-$niveles}" ;;
esac
[ -x "$app" ] || { echo "Falta $app."; exit 1; }
# Lo anterior se aparta, no se borra.
if [ "$2" = nuevo ] && [ -d "$datos" ]; then mv "$datos" "$datos-$(date +%Y%m%d-%H%M%S)"; fi
[ -f "$datos/lumbre.db" ] || python3 "$raiz/scripts/datos_de_prueba.py" "$datos" "$version" $niveles || exit 1
if [ "$fase" = google ]; then
  puerto=14230
  node "$raiz/scripts/google-de-prueba.mjs" $puerto &
  servidor=$!
  trap 'kill $servidor 2>/dev/null' EXIT INT TERM
  XDG_DATA_HOME="$datos/sistema" LUMBRE_DATOS="$datos" LUMBRE_GOOGLE="http://127.0.0.1:$puerto" "$app"
  exit
fi
# También lo que guarda WebKit aparte de la base, para no tocar la carpeta de la app de diario.
XDG_DATA_HOME="$datos/sistema" LUMBRE_DATOS="$datos" exec "$app"
