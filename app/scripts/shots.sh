#!/bin/bash
# usage : scripts/shots.sh <sortie.jpg> <taille LxH> <t> <id[&options][:az]>...   (serveur sur :5199)
OUT=$1; SIZE=$2; T=$3; shift 3
S=${TMPDIR:-/tmp}/shots-$$; mkdir -p $S; cd "$(dirname "$0")/.."
node scripts/shot.mjs $S $SIZE $T "$@"
~/projects/monteur-ia/tools/bin/ffmpeg -y -loglevel error -pattern_type glob -i "$S/*.png" -vf "tile=${COLS:-$#}x${ROWS:-1}" "$OUT"; rm -rf $S; echo "$OUT"
