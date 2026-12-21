# Programme sport McFit — plan de conception

Date : 21 décembre 2026. État : en attente de l'accord du fondateur.

## 1. But et raison

Le fondateur et ses voisins vont ensemble à McFit, 3 fois par semaine. Ils veulent un corps musclé de la tête aux pieds, un bon cardio et une bonne mobilité. Ils ne savent pas quels exercices faire, dans quel ordre, avec quel poids, ni comment manger. Les programmes vendus sont chers (de 40 $ une fois à 300 $ par an). Ils veulent donc leur propre programme, gratuit, sous forme d'application.

## 2. Objectifs

- Un programme complet de 3 séances par semaine, fondé sur les chiffres de la recherche.
- Chaque exercice a un schéma, les étapes, les erreurs à éviter et une règle de poids.
- L'application note les séances et dit quand monter le poids.
- Une partie « Mon corps » : photo, mesures, objectif, puis exercices prioritaires.
- Une partie « Manger » : protéines, calories, aliments bon marché en Allemagne.
- Coût de fonctionnement : zéro. Aucune photo ne quitte le téléphone.

## 3. Hors du projet

- Pas de comptes, pas de serveur, pas de classement entre voisins (possible plus tard).
- Pas d'application sur les stores.
- Pas de correction du geste en vidéo en direct (possible plus tard).
- Pas d'avis médical.

## 4. Ce qui serait un échec

- Une application qui promet de « voir » la masse musculaire ou le taux de graisse sur une photo. La détection du corps ne mesure pas cela.
- Des images prises sans droit sur d'autres sites.
- Des schémas laids ou peu clairs. Le fondateur a déjà refusé plusieurs rendus faits par code sur d'autres projets.
- Une application lente ou qui ne marche pas sans réseau dans la salle.

## 5. Contraintes

- Téléphone d'abord (écran étroit, une main, entre deux séries).
- Français.
- Fonctionne hors ligne après la première ouverture.
- Matériel McFit : machines, poids libres, poulies, appareils de cardio.

## 6. Façons de construire

| Façon | Avantage | Défaut |
|---|---|---|
| **A. Application web installable (choisie)** | Gratuite, un lien suffit, hors ligne, données sur le téléphone | Pas de partage entre voisins |
| B. Application des stores | Icône « officielle » | Compte payant, validation, trop lourd |
| C. Site avec comptes et base de données | Progrès partagés | Mots de passe, serveur, photos à protéger |

Choix : A. Le fondateur a parlé de résultats et non de technique. Ce choix est donc celui de Claude.

Choix techniques de Claude : Vite + React + TypeScript, données dans le stockage du téléphone (IndexedDB), mode hors ligne par service worker, MediaPipe Pose Landmarker (Apache 2.0) pour la photo, hébergement gratuit en pages statiques. Dossier : `~/projects/programme-sport`.

## 7. Le programme

### Ce que disent les meilleurs

- Les programmes gratuits les plus suivis pour 3 jours (r/Fitness, GZCLP, 5/3/1) sont tous en corps entier. Leur défaut connu : peu de travail pour bras, épaules et mollets.
- Recherche : environ 10 séries par muscle et par semaine ; 2 passages par semaine valent mieux qu'un ; 6 à 15 répétitions ; arrêt 1 à 2 répétitions avant l'échec ; repos de 90 s à 3 min.
- Le cardio ne freine pas le muscle s'il vient après la musculation.

### Structure

Trois séances en corps entier : A, B, C. Un jour de repos au moins entre deux séances. Durée : 65 à 75 minutes.

Chaque séance : 5 min de mobilité, 7 exercices, 10 à 12 min de cardio.

| | Séance A | Séance B | Séance C |
|---|---|---|---|
| 1 | Squat barre (ou presse) 3 × 6-10 | Soulevé de terre roumain 3 × 8-10 | Presse à cuisses 3 × 10-12 |
| 2 | Développé couché 3 × 6-10 | Développé incliné haltères 3 × 8-12 | Tractions assistées 3 × 6-10 |
| 3 | Tirage vertical 3 × 8-12 | Tirage horizontal poulie 3 × 8-12 | Pec machine ou dips assistés 3 × 10-12 |
| 4 | Développé épaules haltères 2 × 8-12 | Fentes haltères 3 × 10-12 | Hip thrust 3 × 8-12 |
| 5 | Leg curl 3 × 10-15 | Élévations latérales 3 × 12-15 | Face pull 3 × 12-15 |
| 6 | Curl biceps 2 × 10-15 | Extension triceps poulie 3 × 10-15 | Curl marteau 2 × 10-15 + triceps 2 × 10-15 |
| 7 | Planche 3 × 30-60 s | Mollets 3 × 10-15 | Relevé de jambes 3 × 8-15 |

Total : environ 9 à 12 séries par grand groupe musculaire et par semaine.

### Poids

- **Premier poids** : commencer léger, faire 5 répétitions, ajouter du poids tant que le geste reste propre et rapide. Le premier poids de travail est celui qui laisse 2 répétitions de réserve en fin de série.
- **Progression** (double progression) : quand toutes les séries atteignent le haut de la fourchette, le poids monte à la séance suivante (+2,5 kg haut du corps, +5 kg bas du corps, ou le plus petit cran de la machine).
- **Blocage** : 3 séances sans progrès sur un exercice → −10 % et on remonte.
- L'application calcule cela seule à partir des séances notées.

### Cardio et mobilité

- Après la musculation : 10 à 12 min. Alternance : une séance douce, une séance en intervalles, une au choix. Vélo, rameur ou marche inclinée plutôt que course.
- Hors salle : marche. But OMS : 150 min d'effort modéré par semaine.
- Mobilité : 5 min avant la séance (hanches, épaules, chevilles, dos), étirements tenus 10 à 30 s.

### Adaptation par personne

Le questionnaire (niveau, objectif, douleurs) et « Mon corps » changent le programme ainsi :
- Niveau débutant : machines à la place des barres pendant 4 semaines.
- Priorité à une zone : +2 à +4 séries par semaine pour cette zone, exercice placé plus tôt dans la séance.
- Douleur déclarée : exercice remplacé par une variante douce, et conseil de voir un médecin si la douleur dure.

## 8. « Mon corps » : ce que la photo peut faire

La détection donne 33 points d'articulation. Elle mesure bien, sur une photo de face et une photo de profil :
- le rapport largeur d'épaules / largeur de hanches ;
- l'inclinaison des épaules et du bassin ;
- la position de la tête et des épaules vers l'avant (profil).

Elle ne mesure pas la masse musculaire, la graisse, ni les tours de bras ou de taille.

Donc les priorités viennent de trois sources :
1. les mesures de la photo (carrure, posture) ;
2. le style de corps voulu, choisi parmi des silhouettes (par exemple : athlétique en V, massif, sec et dessiné) ;
3. les réponses de la personne (zones jugées faibles, tours mesurés au mètre ruban, en option).

Résultat affiché : 2 ou 3 zones prioritaires, les exercices ajoutés, et la raison en une phrase. Les photos restent dans le téléphone. La personne peut les comparer dans le temps (avant / après) et les effacer.

## 9. « Manger »

- Protéines : 1,6 à 2,0 g par kg de poids et par jour, en 3 ou 4 repas.
- Prise de muscle : +10 à +20 % de calories. Perte de graisse : déficit visant −0,5 à −0,7 % du poids par semaine.
- Calories estimées par la formule de Mifflin-St Jeor et le niveau d'activité.
- Créatine : 3 à 5 g par jour, en option.
- Liste d'aliments bon marché vendus chez Penny (le magasin est en bas de chez le fondateur) : Magerquark, œufs, flocons d'avoine, lentilles, poulet, riz, et autres produits de la gamme Penny. Plus 3 journées types faites avec ces aliments. Les prix ne sont pas affichés, car ils changent.

## 10. Écrans

- **Aujourd'hui** : séance du jour, poids proposé, valeurs de la dernière fois, cases par série, minuteur de repos automatique avec son, message de progression.
- **Programme** : les 3 séances et la fiche de chaque exercice (schéma en 2 positions, 3 à 4 étapes, 2 à 3 erreurs, muscles travaillés, variante).
- **Mon corps** : photo, mesures, objectif, priorités, avant / après.
- **Manger** : chiffres personnels et repas types.
- Premier lancement : questionnaire court (prénom, taille, poids, niveau, objectif, douleurs).
- Sauvegarde : export et import d'un fichier, pour changer de téléphone.

## 11. Schémas d'exercices

Demande du fondateur (21 déc. 2026, à la voix) : des images et aussi des vidéos qui montrent comment enchaîner le mouvement, pas forcément avec des humains, plutôt en style dessiné.

**Changement du 21 déc. 2026.** Le fondateur a refusé le personnage dessiné en 2D. Il a envoyé une vidéo de référence (TikTok @fitonomy.coaching) : mannequin 3D blanc brillant, sans visage, tapis noir, fond bleu, muscles qui s'allument, pointillés pour le trajet, titre lumineux en majuscules, caméra qui bouge. Il a validé l'essai 3D du squat (« Oui, continue »).

Donc chaque exercice est montré par un mannequin 3D animé dans l'application (three.js) :
- matière blanche brillante, contre-jours bleus, tapis noir, fond bleu ;
- mouvement calculé (pieds et mains fixés par cinématique inverse), en boucle, avec ralenti et pause ;
- caméra qui tourne lentement ; l'utilisateur peut aussi tourner la vue avec le doigt ;
- muscles principaux en rouge à la descente et en vert à l'effort ; trajet en pointillés et flèche ;
- le matériel (barre, haltères, banc, machine, poulie) est dessiné en formes simples.

Modèle 3D : pour l'instant « Xbot » (exemples three.js, origine Mixamo, droits incertains pour une diffusion publique). Le code permet de le remplacer. Cible : le corps « Superhero » de Quaternius (CC0), que le fondateur doit télécharger lui-même (le site demande un clic). Les images de wger ne servent plus.

## 12. Ordre de livraison

1. **Essai** : une seule fiche d'exercice (squat). Fait : la version 2D a été refusée, la version 3D a été validée le 21 déc. 2026. Rien d'autre n'est construit avant ce oui.
2. Programme complet, suivi des séances, progression, minuteur, mode hors ligne.
3. « Manger ».
4. « Mon corps » avec la photo.
5. Mise en ligne sur un lien privé, après son accord.

## 13. Choix de Claude après relecture

- **Téléphones** : l'application vise iPhone et Android. Pendant une séance, l'écran reste allumé, et le minuteur sonne et vibre. Au premier lancement, l'application demande de l'ajouter à l'écran d'accueil (sinon un iPhone peut effacer les données). Elle rappelle la sauvegarde par fichier une fois par mois.
- **Posture** : si la photo montre une épaule plus haute ou une tête en avant, l'application affiche une note neutre et ajoute du travail de mobilité et de tirage (face pull, étirements). Elle ne pose pas de diagnostic.
- **Si le dessin du squat est refusé** : Claude redessine deux fois au plus, selon les remarques. Ensuite, les images de wger remplacent les dessins.
- **Règles alimentaires** : le questionnaire demande halal, végétarien, sans lactose ou aucune règle. La liste d'aliments et les journées types s'adaptent.
- **Question ouverte pour le fondateur** : le groupe compte-t-il seulement des hommes, ou aussi des femmes ? La réponse change le personnage dessiné et les silhouettes proposées.

## 14. Laissé au constructeur

Le style visuel exact, les textes des fiches, les seuils de posture, la liste des variantes par exercice, les tests.
