#!/bin/bash
# usage : scripts/sheet.sh <sortie.jpg> [t] [options, ex. "&sexe=f"]  -> planche de tous les exercices (serveur sur :5199)
OUT=$1; T=${2:-0.5}; OPT=$3; cd "$(dirname "$0")/.."
ids=$(ls src/three/poses/*.ts | xargs -n1 basename | sed 's/\.ts$//' | grep -v -E '^(index|types)$' | while read i; do echo "$i$OPT"; done)
COLS=5 ROWS=5 scripts/shots.sh "$OUT" 360x480 $T $ids
