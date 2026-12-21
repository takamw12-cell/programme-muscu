# Application Programme Sport — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Une application web installable, en français, qui donne le programme 3 séances, montre chaque exercice par un mannequin 3D animé, note les séances, calcule les poids, les repas (Penny) et les priorités par photo.

**Architecture:** Application statique Vite + React + TypeScript dans `app/`. La logique (progression, nutrition, priorités) est en fonctions pures testées avec Vitest. Le 3D est un module isolé (`src/three/`) : un « rig » générique (cinématique inverse sur squelette Mixamo) + un fichier de pose par exercice. Toutes les données restent sur le téléphone (IndexedDB via idb-keyval).

**Tech Stack:** Vite 5, React 18, TypeScript, three 0.160, idb-keyval, vite-plugin-pwa, @mediapipe/tasks-vision, Vitest.

**Spec:** `docs/2026-12-21-programme-sport-design.md`

## Global Constraints

- Textes de l'interface en français. Téléphone d'abord : largeur 360 à 430 px.
- Coût de fonctionnement zéro. Aucune photo ni donnée ne quitte le téléphone. Aucun appel réseau après le premier chargement.
- Hors ligne après la première ouverture (modèle 3D, modèle de pose et wasm servis par l'application, pas par un CDN).
- Style : fond bleu nuit (`#081233`), cartes `#0f1d4a`, rouge `#ff3b4e`, vert `#35ff8a`, bleu clair `#58b6ff`, titres en majuscules lumineuses (repris de `essai3d/template.html`).
- Pas d'avis médical ; « Mon corps » n'annonce jamais masse musculaire ni graisse.
- Le modèle 3D est remplaçable : tout accès aux os passe par `BONE_MAP` dans `src/three/rig.ts`.

## Review Focus

- Première séance sans historique : l'écran propose « Trouve ton poids » et pas un poids inventé.
- Saisie de répétitions hors fourchette (0, 30) ou poids vide : pas de plantage, pas de progression calculée sur une série vide.
- Stockage effacé par le téléphone : l'application repart du questionnaire ; l'import d'un fichier de sauvegarde restaure tout.
- Photo sans personne, ou personne coupée : message clair, aucune mesure affichée.
- Téléphone lent sans WebGL : la fiche montre les étapes en texte et un message, pas un écran noir.

## File Structure

```
app/
  index.html  vite.config.ts  package.json
  public/models/mannequin.glb      public/pose/ (modèle + wasm MediaPipe)
  src/
    main.tsx  App.tsx  styles.css
    data/exercises.ts   21 exercices : textes, séries, muscles, incrément, variantes
    data/sessions.ts    séances A, B, C ; cardio ; mobilité
    data/foods.ts       aliments Penny et 3 journées types par règle alimentaire
    logic/progression.ts  logic/nutrition.ts  logic/priorities.ts  logic/program.ts
    store/db.ts         lecture, écriture, export, import
    three/rig.ts        chargement, BONE_MAP, IK 2 os, matière, surbrillance
    three/stage.ts      scène, lumières, caméra, boucle, contrôle tactile
    three/props.ts      barre, haltères, banc, machine, poulie (formes simples)
    three/poses/*.ts    une pose par exercice : (t, rig, props) => void
    three/ExerciseStage.tsx  composant React
    screens/Today.tsx Programme.tsx ExerciseSheet.tsx Body.tsx Food.tsx Onboarding.tsx Settings.tsx
    body/measure.ts     points MediaPipe -> mesures
  tests/*.test.ts
```

---

### Task 1: Socle, données du programme, stockage

**Files:** Create `app/` (Vite React TS), `src/data/exercises.ts`, `src/data/sessions.ts`, `src/store/db.ts`, `tests/data.test.ts`.

**Interfaces — Produces:**
```ts
type MuscleId = 'quadriceps'|'fessiers'|'ischios'|'mollets'|'pectoraux'|'dos'|'epaules'|'biceps'|'triceps'|'abdos'|'lombaires';
type Zone = 'jambes'|'fessiers'|'pectoraux'|'dos'|'epaules'|'bras'|'abdos'|'mollets';
interface Exercise { id: string; name: string; sets: number; repMin: number; repMax: number; restSec: number;
  unit: 'kg'|'sec'|'reps'; incrementKg: number; primary: MuscleId[]; secondary: MuscleId[]; zone: Zone;
  steps: string[]; mistakes: string[]; equipment: string; beginnerSwap?: string; painSwap?: Partial<Record<Pain,string>>; }
type Pain = 'genou'|'dos'|'epaule'|'aucune';
interface Profile { name: string; sex: 'homme'|'femme'; age: number; heightCm: number; weightKg: number;
  level: 'debutant'|'intermediaire'; goal: 'muscle'|'seche'|'forme'; style: 'v'|'massif'|'sec'; pains: Pain[];
  diet: 'aucune'|'halal'|'vegetarien'|'sans-lactose'; weakZones: Zone[]; createdAt: string; }
interface SetLog { reps: number; kg: number; }
interface WorkoutLog { date: string; session: 'A'|'B'|'C'; entries: Record<string, SetLog[]>; }
EXERCISES: Record<string, Exercise>;  SESSIONS: Record<'A'|'B'|'C', string[]>;
db.getProfile/saveProfile, db.getLogs/addLog, db.exportAll(): Promise<string>, db.importAll(json: string): Promise<void>
```
Valeurs : séries et fourchettes copiées du tableau du § 7 de la spec. `incrementKg` 5 pour squat, soulevé de terre roumain, presse, hip thrust ; 2,5 sinon. Repos 120 s pour les exercices 1 à 4 de chaque séance, 90 s pour les autres.

- [ ] Test : chaque id de `SESSIONS` existe dans `EXERCISES` ; chaque séance a 7 exercices ; `repMin < repMax` ; chaque zone reçoit entre 6 et 14 séries par semaine ; `importAll(exportAll())` rend les mêmes données ; `importAll('pas du json')` rejette sans effacer.
- [ ] Implémenter, lancer `npx vitest run`, commit.

### Task 2: Progression des poids

**Files:** `src/logic/progression.ts`, `tests/progression.test.ts`.

**Interfaces — Produces:** `suggest(ex: Exercise, history: SetLog[][]): { kg: number|null; note: 'trouver'|'garder'|'monter'|'baisser' }` (history = séances passées de cet exercice, la plus récente en dernier).

- [ ] Tests : historique vide → `{kg:null,note:'trouver'}` ; toutes les séries à `repMax` → `kg + incrementKg`, `'monter'` ; une série sous `repMax` → même kg, `'garder'` ; 3 séances de suite au même kg sans total de répétitions en hausse → `kg × 0,9` arrondi à 2,5, `'baisser'` ; séries à 0 répétition ignorées ; séance sans série valide ignorée.
- [ ] Implémenter, tests, commit.

### Task 3: Rig 3D et scène

**Files:** `src/three/rig.ts`, `stage.ts`, `props.ts`, `ExerciseStage.tsx`, `poses/index.ts`, `poses/squat.ts` (porté depuis `essai3d/src/main.js`).

**Interfaces — Produces:**
```ts
interface Rig { bones: Record<BoneName, THREE.Bone>; len: { thigh:number; shin:number; torso:number; upperArm:number; foreArm:number; hipX:number; ankleY:number; shoulderY:number };
  reset(): void; setHips(pos: Vector3, pitch: number, roll?: number, yaw?: number): void; bendSpine(pitch: number, twist?: number): void;
  leg(side: 'L'|'R', ankle: Vector3, pole: Vector3, footPitch?: number): void; arm(side: 'L'|'R', hand: Vector3, pole: Vector3): void;
  grip(side: 'L'|'R', amount: number): void; head(pitch: number): void; highlight(muscles: MuscleId[], level: number, color: 'red'|'green'): void; }
interface PoseDef { camera: { az: number; swing: number; height: number; dist: number; lookY: number };
  phases: [down: number, hold: number, up: number, rest: number]; cues: [string,string,string,string];
  props(p: Props): void; apply(t: number, rig: Rig, p: Props): void; path?(rig: Rig): [Vector3, Vector3]; }
POSES: Record<string, PoseDef>
<ExerciseStage exerciseId={string} compact?={boolean} />
```
`highlight` : table muscle → os (quadriceps : UpLeg ; fessiers : Hips ; mollets : Leg ; pectoraux et dos : Spine2 + Spine1 ; épaules : Shoulder + Arm ; biceps et triceps : Arm ; abdos et lombaires : Spine).

- [ ] Vérification : `npm run shots -- squat` écrit une planche (t = 0 ; 0,5 ; 1) ; les pieds restent sur le tapis, la barre reste sur le dos, les doigts serrent la barre.
- [ ] Sans WebGL : le composant affiche « Animation indisponible sur ce téléphone » et ne plante pas (test avec `getContext` simulé à `null`).
- [ ] Commit.

### Task 4: Les 20 autres poses

**Files:** `src/three/poses/<id>.ts` pour chaque exercice des séances A, B, C ; `scripts/shots.mjs`.

- [ ] Pour chaque exercice : pose à t = 0 et t = 1, matériel, angle de caméra, 4 consignes.
- [ ] Vérification : planche de contrôle de tous les exercices (2 images chacun) relue à l'œil : mains sur la poignée, pieds posés, pas de membre qui traverse le corps ou le matériel, muscle allumé = muscle principal.
- [ ] Commit par séance (A, B, C).

### Task 5: Écrans Aujourd'hui, Programme, fiche, questionnaire

**Files:** `src/screens/*.tsx`, `src/logic/program.ts`, `App.tsx`, `styles.css`, `tests/program.test.ts`.

**Interfaces — Produces:** `nextSession(logs: WorkoutLog[]): 'A'|'B'|'C'` (A puis B puis C en boucle) ; `personalise(profile: Profile, priorities: Zone[]): Record<'A'|'B'|'C', {id:string; sets:number}[]>`.

Règles de `personalise` (spec § 7) : débutant pendant ses 4 premières semaines → `beginnerSwap` ; zone prioritaire → +1 série sur chaque exercice de la zone (au plus +4 par semaine) et exercice remonté d'un rang ; douleur → `painSwap`.

- [ ] Tests de `nextSession` et `personalise` avec ces règles.
- [ ] Aujourd'hui : poids proposé par `suggest`, « dernière fois », saisie des répétitions par série (boutons − / +), minuteur de repos (son + vibration, écran maintenu allumé par Wake Lock), cardio et mobilité en fin de liste, bouton « Terminer la séance ».
- [ ] Vérification en navigateur sans tête : faire une séance entière, relancer, voir « dernière fois ».
- [ ] Commit.

### Task 6: Manger

**Files:** `src/logic/nutrition.ts`, `src/data/foods.ts`, `src/screens/Food.tsx`, `tests/nutrition.test.ts`.

**Interfaces — Produces:** `targets(p: Profile): { kcal: number; proteinG: [number, number]; note: string }`.

Formules : Mifflin-St Jeor (homme : 10 × kg + 6,25 × cm − 5 × âge + 5 ; femme : − 161) × 1,55 ; muscle +12 %, sèche −18 %, forme 0 ; protéines 1,6 à 2,0 g/kg ; créatine 3 à 5 g en option.

- [ ] Tests : homme 80 kg, 180 cm, 25 ans, muscle → 3 133 kcal (± 5), protéines [128, 160] ; sèche → 2 294 (± 5).
- [ ] 3 journées types par règle alimentaire, avec des produits vendus chez Penny, sans prix.
- [ ] Commit.

### Task 7: Mon corps

**Files:** `src/body/measure.ts`, `src/logic/priorities.ts`, `src/screens/Body.tsx`, `public/pose/*`, `tests/body.test.ts`.

**Interfaces — Produces:** `measure(front: Landmark[], side?: Landmark[]): { shoulderHipRatio: number; shoulderTiltDeg: number; hipTiltDeg: number; headForwardDeg?: number } | { error: 'personne'|'coupe' }` ; `priorities(p: Profile, m?: Measures): { zone: Zone; reason: string }[]` (2 ou 3 zones).

Règles : visibilité < 0,6 sur épaules, hanches ou chevilles → `'coupe'` ; style « v » et ratio < 1,35 → épaules et dos ; « massif » → pectoraux et jambes ; « sec » → abdos et jambes ; `weakZones` passent en tête ; inclinaison > 3° ou tête en avant > 15° → note neutre + mobilité, sans changer les zones.

- [ ] Tests avec points fabriqués pour chaque règle et pour les deux erreurs.
- [ ] Écran : deux photos (face, profil), silhouettes pour le style, résultat avec raisons, avant / après, bouton « Effacer mes photos ».
- [ ] Commit.

### Task 8: Hors ligne, sauvegarde, contrôle final

**Files:** `vite.config.ts` (vite-plugin-pwa, précache du modèle et de `public/pose`), `src/screens/Settings.tsx`, `public/manifest`, icônes.

- [ ] Construire (`npm run build`), servir `dist/`, charger une fois, couper le réseau (mode hors ligne du navigateur sans tête), recharger : l'application et une animation marchent.
- [ ] Export puis import d'un fichier dans un profil vide : les séances reviennent.
- [ ] Captures 390 × 844 de chaque écran relues ; `npx vitest run` vert ; commit.
