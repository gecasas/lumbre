#!/bin/sh
# Pone la versión de `main` como la app de diario, solo para este usuario y sin abrirla.
#   npm run instalar               comprueba, compila e instala
#   npm run instalar -- compilada  instala lo que ya está compilado de `main`
# Tus datos no se tocan: están en otra carpeta. La versión anterior se queda al lado, como `lumbre.anterior`.
set -e
cd "$(dirname "$0")/.."
casa="${LUMBRE_INSTALAR_EN:-${XDG_DATA_HOME:-$HOME/.local/share}}"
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

mkdir -p "$app" "$casa/applications" "$casa/icons/hicolor/128x128/apps" "$casa/icons/hicolor/512x512/apps"
# Se copia al lado y se cambia de golpe: aunque la app esté abierta o se vaya la luz, siempre queda una entera.
cp "$binario" "$app/lumbre.nueva"
chmod 755 "$app/lumbre.nueva"
[ ! -f "$app/lumbre" ] || cp "$app/lumbre" "$app/lumbre.anterior"
mv "$app/lumbre.nueva" "$app/lumbre"
git describe --tags --always > "$app/version"

cp src-tauri/icons/128x128.png "$casa/icons/hicolor/128x128/apps/lumbre.png"
cp src-tauri/icons/icon.png "$casa/icons/hicolor/512x512/apps/lumbre.png"
cat > "$casa/applications/lumbre.desktop" <<EOF
[Desktop Entry]
Type=Application
Name=Lumbre
Comment=Planificador personal
Exec="$app/lumbre"
Icon=lumbre
Terminal=false
Categories=Office;Calendar;
StartupWMClass=lumbre
EOF
echo "Instalada la versión $(cat "$app/version") en $app. Si estaba abierta, ciérrala y vuelve a abrirla."
