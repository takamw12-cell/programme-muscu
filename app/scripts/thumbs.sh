#!/bin/bash
# Vignettes des exercices (public/img/ex) : scripts/thumbs.sh   (serveur sur :5199)
S=${TMPDIR:-/tmp}/thumbs-$$; mkdir -p $S; cd "$(dirname "$0")/.."; FF=~/projects/monteur-ia/tools/bin/ffmpeg
ids=$(ls src/three/poses/*.ts | xargs -n1 basename | sed 's/\.ts$//' | grep -v -E '^(index|types)$')
for sx in h f; do
  D=public/img/ex; OPT=""; [ $sx = f ] && D=public/img/ex-f && OPT="&sexe=f"; mkdir -p $D $S/$sx
  NAMED=1 node scripts/shot.mjs $S/$sx 600x800 0.7 $(for i in $ids; do echo "$i$OPT"; done)
  for f in $S/$sx/*.png; do id=$(basename $f .png | cut -d- -f2-); $FF -y -loglevel error -i $f -vf "crop=480:540:60:120,scale=288:324" -c:v libwebp -q:v 82 $D/$id.webp; done
done
rm -rf $S; ls public/img/ex public/img/ex-f | wc -l
