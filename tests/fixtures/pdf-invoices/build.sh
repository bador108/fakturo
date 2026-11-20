#!/usr/bin/env bash
# Vygeneruje testovací PDF (fiktivní data) z HTML ve složce src/ pomocí headless Chrome.
# Naskenovaný doklad (scanned.pdf) vzniká tak, že se stránka vyfotí do PNG a vloží jako obrázek, bez textové vrstvy.
set -euo pipefail
cd "$(dirname "$0")"
CHROME="${CHROME:-google-chrome}"
for f in idoklad-style fakturoid-style eur-no-ico; do
  "$CHROME" --headless=new --no-sandbox --disable-gpu --no-pdf-header-footer --print-to-pdf="$f.pdf" "file://$PWD/src/$f.html" >/dev/null 2>&1
done
"$CHROME" --headless=new --no-sandbox --disable-gpu --hide-scrollbars --window-size=794,1123 --screenshot="src/scan.png" "file://$PWD/src/fakturoid-style.html" >/dev/null 2>&1
cat > src/scan.html <<HTML
<!doctype html><meta charset="utf-8"><style>@page{size:A4;margin:0}body{margin:0}img{width:210mm;height:297mm;display:block}</style><img src="scan.png">
HTML
"$CHROME" --headless=new --no-sandbox --disable-gpu --no-pdf-header-footer --print-to-pdf="scanned.pdf" "file://$PWD/src/scan.html" >/dev/null 2>&1
