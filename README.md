# Programme muscu

Application web gratuite pour s'entraîner en salle, 3 séances par semaine. Elle marche hors ligne et garde toutes les données dans le téléphone.

Application en ligne : https://takamw12-cell.github.io/programme-muscu/

## Ce qu'elle fait

- Un programme sur 3 séances, adapté au niveau, au but, aux douleurs, au sexe et à la morphologie.
- 25 exercices montrés en 3D par un homme ou une femme : le muscle travaillé apparaît en rouge sous la peau.
- La charge conseillée à chaque séance, un minuteur de repos, l'historique des séances.
- Un coach : charge de départ selon le poids du corps, pesée de la semaine, calories corrigées, conseils d'exercices selon la morphologie lue sur une photo (la photo ne quitte pas le téléphone).
- Des repas camerounais et européens avec les protéines et une liste de courses.
- Un compte par personne sur le même téléphone.

## Lancer l'application

```bash
cd app
npm install
npm run dev
```

Tests : `npx vitest run`. Construction : `npx vite build` (le site est dans `app/dist`).

## Organisation

| Dossier | Contenu |
|---|---|
| `app/src` | L'application (React, TypeScript, three.js) |
| `app/src/three` | Le personnage 3D : squelette, prises des mains, poses des 25 exercices |
| `app/src/logic` | Programme, progression, coach, nutrition, morphologie |
| `app/scripts` | Contrôles automatiques (accessibilité, parcours hors ligne) et captures |
| `outils` | Scripts Blender et Node qui fabriquent les modèles 3D |
| `docs` | Le cahier des charges d'origine |
| `livraison` | Images des versions successives |

## Fabriquer les modèles 3D

1. `outils/make_anat.py` (Blender 4.2) lit les muscles du modèle Z-Anatomy et écrit `muscles.npz`.
2. `outils/make_mh.py` (Blender 4.2 + extension MPFB2) crée un corps MakeHuman, puis y pose les muscles.
3. `outils/pack2.mjs` compresse le fichier pour le téléphone.

## Licences et crédits

Le code de l'application est sous licence MIT (fichier `LICENSE`) : tu peux le lire, le modifier et le réutiliser librement, en gardant la mention de l'auteur.

Les éléments suivants viennent d'autres auteurs et gardent leur licence :

| Élément | Auteur | Licence |
|---|---|---|
| Muscles en 3D (dans `app/public/models/*.glb`) | Z-Anatomy (Gauthier Kervyn, Marcin Zielinski), d'après BodyParts3D © The Database Center for Life Science | CC BY-SA 4.0 ; BodyParts3D : CC BY-SA 2.1 Japon |
| Corps, peau, cheveux, tenues, chaussures | MakeHuman et sa communauté, via MPFB2 | CC0 |
| Cartes du corps en 2D | ELABBASSI Hicham, react-native-body-highlighter | MIT |
| Photos | Voir `app/public/img/CREDITS.md` | Unsplash, Wikimedia Commons (CC BY, CC BY-SA) |

Les fichiers `app/public/models/*.glb` contiennent les muscles de Z-Anatomy, modifiés et animés : ils sont partagés sous CC BY-SA 4.0.

Ce programme donne des conseils généraux. Il ne remplace pas un médecin.
