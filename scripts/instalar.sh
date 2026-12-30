#!/bin/sh
# Pone la versión de `main` como la app de diario, solo para este usuario y sin abrirla: programa, iconos y
# accesos en el menú y en el escritorio.
#   npm run instalar               comprueba, compila e instala
#   npm run instalar -- compilada  instala lo que ya está compilado de `main`
# Tus datos no se tocan: están en otra carpeta. La versión anterior se queda al lado, como `lumbre.anterior`.
set -e
cd "$(dirname "$0")/.."
casa="${XDG_DATA_HOME:-$HOME/.local/share}"
app="$casa/lumbre-app"
binario=src-tauri/target/release/lumbre

[ "$(git branch --show-current)" = main ] || { echo 'Solo se instala desde main: git switch main'; exit 1; }
[ -z "$(git status --porcelain)" ] || { echo 'Hay cambios sin guardar en git. No se instala nada.'; exit 1; }
if [ "$1" != compilada ]; then
  npm run check
  npm run compilar
fi
[ -x "$binario" ] || { echo "Falta $binario."; exit 1; }
# La de medir lleva dentro el panel de desarrollo y otra carpeta de datos: nunca debe acabar aquí.
if grep -q LUMBRE_ESCENA "$binario"; then echo 'Lo compilado es la versión de medir. Usa npm run compilar.'; exit 1; fi

mkdir -p "$app" "$casa/applications"
# Se copia al lado y se cambia de golpe: aunque la app esté abierta o se vaya la luz, siempre queda una entera.
cp "$binario" "$app/lumbre.nueva"
chmod 755 "$app/lumbre.nueva"
# `lumbre.anterior` es la de la fase anterior: reinstalar la misma fase con un arreglo no la pisa.
fase=$(git describe --tags --match 'fase-*' --abbrev=0)
puesta=$(sed 's/-[0-9]*-g[0-9a-f]*$//' "$app/version" 2>/dev/null || true)
[ ! -f "$app/lumbre" ] || [ "$puesta" = "$fase" ] || cp "$app/lumbre" "$app/lumbre.anterior"
mv "$app/lumbre.nueva" "$app/lumbre"
git describe --tags --match 'fase-*' --always > "$app/version"

for icono in src-tauri/icons/*x*.png; do
  tamano=$(basename "$icono" .png)
  mkdir -p "$casa/icons/hicolor/$tamano/apps"
  cp "$icono" "$casa/icons/hicolor/$tamano/apps/lumbre.png"
done

# `StartupWMClass` es el nombre con el que se presenta la ventana: por él sabe KDE que es de este acceso.
menu="$casa/applications/lumbre.desktop"
cat > "$menu" <<EOF
[Desktop Entry]
Type=Application
Name=Lumbre
Comment=Personal planner
Comment[es]=Planificador personal
Exec="$app/lumbre"
Icon=lumbre
Terminal=false
Categories=Office;Calendar;
StartupWMClass=lumbre
EOF

# El del escritorio se crea una sola vez y después es tuyo: si lo borras, lo mueves o lo cambias, se queda así.
hecho="$app/escritorio-hecho"
escritorio=$(xdg-user-dir DESKTOP 2>/dev/null || true)
if [ ! -e "$hecho" ] && [ -d "$escritorio" ] && [ "$(realpath "$escritorio")" != "$(realpath "$HOME")" ]; then
  if [ ! -e "$escritorio/lumbre.desktop" ] && ! grep -qsF "$app/lumbre" "$escritorio"/*.desktop; then
    # Con permiso de ejecución, KDE lo abre sin preguntar si te fías.
    cp "$menu" "$escritorio/lumbre.desktop"
    chmod 755 "$escritorio/lumbre.desktop"
  fi
  touch "$hecho"
fi

# KDE solo mira qué carpetas de iconos hay al arrancar la sesión. Sin este aviso, el menú enseña una hoja en blanco.
if command -v dbus-send > /dev/null; then
  dbus-send --session --type=signal /KIconLoader org.kde.KIconLoader.iconChanged int32:0 2>/dev/null || true
fi
if command -v kbuildsycoca6 > /dev/null; then kbuildsycoca6 > /dev/null 2>&1 || true; fi
echo "Instalada la versión $(cat "$app/version") en $app. Si estaba abierta, ciérrala y vuelve a abrirla."
