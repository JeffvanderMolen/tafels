#!/usr/bin/env bash
# Stopt de deploy als er iets in de build staat dat nooit online mag:
# back-ups met voortgang, .env-bestanden of de testvoortgang van de dev-server.
set -euo pipefail
DIST="${1:-dist}"

if [ ! -d "$DIST" ]; then
  echo "Map $DIST bestaat niet. Bouw eerst met npm run build." >&2
  exit 1
fi

fout=0
verboden=$(find "$DIST" \( -name '*.backup.json' -o -name '.env' -o -name '.env.*' -o -name '*.env' \) -print)
if [ -n "$verboden" ]; then
  echo "Verboden bestanden in $DIST:" >&2
  echo "$verboden" >&2
  fout=1
fi

if grep -rl 'alles-aan-de-beurt' "$DIST" >/dev/null 2>&1; then
  echo "Testvoortgang van de dev-server staat in de build." >&2
  fout=1
fi

if grep -rlE 'fonts\.googleapis\.com|fonts\.gstatic\.com|googletagmanager|google-analytics' "$DIST" >/dev/null 2>&1; then
  echo "Verwijzing naar externe fonts of analytics in de build." >&2
  fout=1
fi

if [ "$fout" -ne 0 ]; then exit 1; fi
echo "Controle van $DIST: in orde."
