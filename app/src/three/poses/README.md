# Écrire une pose d'exercice

Un fichier par exercice : `src/three/poses/<id>.ts`, qui exporte `id` (clé de `EXERCISES`) et `pose: PoseDef`. L'enregistrement est automatique. Modèle : `squat.ts`.

## Repère
- Mètres. Y vers le haut, sol du tapis à y = 0. Le mannequin mesure 1,78 m, regarde vers +Z, sa gauche est +X.
- Tapis noir : 2,6 (X) × 2,2 (Z), centré à l'origine. Garde le corps et le matériel près de l'origine.
- `t` va de 0 à 1 pendant l'« aller », puis revient à 0. `effort: 'out'` si l'effort (phase concentrique) est l'aller, `'back'` si c'est le retour.

## Rig (`../rig.ts`) — appelé dans `apply`, toujours dans cet ordre
1. `rig.setHips(pos, pitch, roll, yaw)` : position monde de l'os du bassin. `pitch` > 0 = buste penché vers l'avant (+Z). Couché sur le dos, tête vers −Z : `pitch = -Math.PI/2`. Assis : pitch ≈ 0 et bassin bas.
2. `rig.bendSpine(pitch, twist)` puis `rig.head(pitch)` (relatifs au bassin).
3. `rig.leg(side, cheville, pole, footPitch, footYaw)` : cinématique inverse. `cheville` = position monde de l'articulation (pied à plat au sol : y = `rig.len.ankleY`). `pole` = direction vers laquelle pointe le genou.
4. `rig.arm(side, grip, pole, closed)` : la main serre le point `grip`. `pole` = direction vers laquelle pointe le coude. `closed` 0..1 = doigts fermés.
- Mesures : `rig.len` (thigh, shin, torso, upperArm, foreArm, hipX, ankleY, hipY, hipDrop, shoulderY, shoulderX). Lectures après pose : `rig.shoulder(side)`, `rig.hipJoint(side)`, `rig.pos('Head')`, etc.
- Bras tendu = upperArm + foreArm + 0,075. Une cible hors d'atteinte est ramenée à la portée : le membre se tend, la main n'atteint pas la cible. Vérifie les distances.

## Matériel (`../props.ts`) — créé dans `setup(p, rig)`, déplacé dans `apply`
`p.barbell(rayonDisques, longueur)`, `p.dumbbell()`, `p.handle(longueur)`, `p.bench(hauteur, zCentre, longueur, largeur)`, `p.box(w,h,d,x,y,z,'pad'|'frame'|'accent')`, `p.post(x,z,hauteur,y0)`, `p.cable()` + `Props.stretch(cable, a, b)`, `p.add(objet three)`. Formes simples, sombres. `setup` rend un objet d'état reçu par `apply`.

## Trajet
`apply` rend le point suivi (barre, haltère, poignée) ; la scène trace les pointillés et la flèche. `pathOffset` décale ce tracé pour qu'il ne soit pas caché par le corps.

## Caméra
`camera: { az, swing, height, dist, lookY, lookZ? }` : `az` en degrés (0 = face, 90 = côté gauche du mannequin), `swing` = balancement lent ±degrés. Choisis l'angle qui montre le mieux le geste et le muscle allumé (muscles du dos : az vers 140 à 160).

## Textes
`cues` : 4 consignes courtes en français pour aller, tenue, retour, repos. Le mot clé entre `<b>…</b>`. `phases` : durées en secondes ; la phase excentrique dure environ 2 s.

## Contrôle (obligatoire)
`TMPDIR=<dossier temporaire> scripts/shots.sh <sortie.png> <id> [id…]` (serveur déjà lancé sur le port 5199) fait une planche t = 0 ; 0,5 ; 1. Variables : `AZ=90` force l'angle, `W`, `H`. Regarde l'image avec l'outil Read. Critères : pieds posés (ou genoux, ou corps sur le banc), mains sur la poignée, aucun membre qui traverse le corps ou le matériel, posture juste pour cet exercice, mouvement d'amplitude réaliste, personnage entier dans le cadre sous le titre et au-dessus des boutons.
