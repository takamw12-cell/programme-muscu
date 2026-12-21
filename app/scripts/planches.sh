#!/bin/bash
# usage : scripts/planches.sh <dossier des captures> <dossier de sortie>  -> 2 planches pour montrer l'application
IN=$1; OUT=$2; FF=~/projects/monteur-ia/tools/bin/ffmpeg; mkdir -p "$OUT"
row() { local out=$1; shift; local ins=() f="" n=0; for x in "$@"; do ins+=(-i "$IN/$x.png"); f+="[$n]scale=390:-1,crop=390:844:0:0,pad=410:864:10:10:color=0x05070c[v$n];"; n=$((n+1)); done
  local cat=""; for i in $(seq 0 $((n-1))); do cat+="[v$i]"; done
  $FF -y -loglevel error "${ins[@]}" -filter_complex "$f${cat}hstack=$n" "$out"; }
row "$OUT/a.png" 1-q0 1-q1 1-q4 1-q5 1-q6; row "$OUT/b.png" 1-q7 1-q9 3-aujourdhui 4-repos 5-fin; row "$OUT/c.png" 7-programme 7-food 7-body 8-fiche 1-q8
$FF -y -loglevel error -i "$OUT/a.png" -i "$OUT/b.png" -filter_complex vstack=2 "$OUT/questionnaire-et-seance.png"
cp "$OUT/c.png" "$OUT/programme-manger-corps.png"; rm "$OUT/a.png" "$OUT/b.png" "$OUT/c.png"; ls "$OUT"
