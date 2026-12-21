export type MuscleId = 'quadriceps' | 'fessiers' | 'ischios' | 'mollets' | 'pectoraux' | 'dos' | 'epaules' | 'biceps' | 'triceps' | 'abdos' | 'lombaires';
export type Zone = 'jambes' | 'fessiers' | 'pectoraux' | 'dos' | 'epaules' | 'bras' | 'abdos' | 'mollets';
export type Pain = 'genou' | 'dos' | 'epaule' | 'aucune';

export interface Exercise {
  id: string; name: string; sets: number; repMin: number; repMax: number; restSec: number;
  unit: 'kg' | 'sec' | 'reps'; incrementKg: number;
  primary: MuscleId[]; secondary: MuscleId[]; zone: Zone;
  steps: string[]; mistakes: string[]; equipment: string;
  tip?: string; beginnerSwap?: string; painSwap?: Partial<Record<Pain, string>>;
}

export const MUSCLE_LABEL: Record<MuscleId, string> = {
  quadriceps: 'Quadriceps', fessiers: 'Fessiers', ischios: 'Ischio-jambiers', mollets: 'Mollets', pectoraux: 'Pectoraux',
  dos: 'Dos', epaules: 'Épaules', biceps: 'Biceps', triceps: 'Triceps', abdos: 'Abdominaux', lombaires: 'Lombaires',
};
export const ZONE_LABEL: Record<Zone, string> = {
  jambes: 'Jambes', fessiers: 'Fessiers', pectoraux: 'Pectoraux', dos: 'Dos', epaules: 'Épaules', bras: 'Bras', abdos: 'Abdominaux', mollets: 'Mollets',
};

type Def = Omit<Exercise, 'id' | 'unit' | 'incrementKg' | 'restSec'> & Partial<Pick<Exercise, 'unit' | 'incrementKg' | 'restSec'>>;
const defs: Record<string, Def> = {
  // ---------- Séance A ----------
  'squat': {
    name: 'Squat barre', sets: 3, repMin: 6, repMax: 10, restSec: 120, incrementKg: 5, zone: 'jambes',
    primary: ['quadriceps', 'fessiers'], secondary: ['ischios', 'lombaires', 'abdos'], equipment: 'Barre et cage à squat',
    steps: ['Pose la barre sur le haut du dos. Écarte les pieds à la largeur des épaules.', 'Inspire et serre le ventre.',
      'Descends en 2 secondes. Pousse les hanches vers l\'arrière et les genoux vers les orteils.',
      'Arrête quand les cuisses sont parallèles au sol.', 'Pousse fort dans le sol et remonte. Souffle en haut.'],
    mistakes: ['Les genoux rentrent vers l\'intérieur.', 'Les talons se lèvent du sol.', 'Le dos s\'arrondit en bas du mouvement.'],
    beginnerSwap: 'presse', painSwap: { genou: 'hip-thrust', dos: 'presse' },
  },
  'developpe-couche': {
    name: 'Développé couché', sets: 3, repMin: 6, repMax: 10, restSec: 120, zone: 'pectoraux',
    primary: ['pectoraux'], secondary: ['triceps', 'epaules'], equipment: 'Banc plat et barre',
    steps: ['Allonge-toi, les yeux sous la barre. Pose les pieds à plat au sol.', 'Serre les omoplates et prends la barre un peu plus large que les épaules.',
      'Descends la barre en 2 secondes vers le milieu de la poitrine.', 'Touche la poitrine sans rebond, puis pousse la barre vers le haut.'],
    mistakes: ['Les fesses se lèvent du banc.', 'Les coudes s\'ouvrent à 90° du corps. Garde-les à 45°.', 'La barre rebondit sur la poitrine.'],
    beginnerSwap: 'pec-machine', painSwap: { epaule: 'pec-machine' },
  },
  'tirage-vertical': {
    name: 'Tirage vertical', sets: 3, repMin: 8, repMax: 12, restSec: 120, zone: 'dos',
    primary: ['dos'], secondary: ['biceps'], equipment: 'Machine à poulie haute',
    steps: ['Assieds-toi et bloque les cuisses sous les coussins.', 'Prends la barre plus large que les épaules.',
      'Sors la poitrine et tire la barre vers le haut de la poitrine.', 'Remonte la barre en 2 secondes, les bras presque tendus.'],
    mistakes: ['Le buste part loin en arrière.', 'La barre passe derrière la nuque.', 'Les épaules montent vers les oreilles.'],
  },
  'developpe-epaules': {
    name: 'Développé épaules haltères', sets: 2, repMin: 8, repMax: 12, restSec: 120, zone: 'epaules',
    primary: ['epaules'], secondary: ['triceps'], equipment: 'Banc avec dossier et haltères',
    steps: ['Assieds-toi, le dos contre le dossier.', 'Monte les haltères à la hauteur des oreilles, les paumes vers l\'avant.',
      'Pousse les haltères au-dessus de la tête sans les cogner.', 'Redescends en 2 secondes jusqu\'aux oreilles.'],
    mistakes: ['Le bas du dos se creuse.', 'Les haltères descendent trop bas et les coudes partent en arrière.'],
    painSwap: { epaule: 'elevations-laterales' },
  },
  'leg-curl': {
    name: 'Leg curl assis', sets: 3, repMin: 10, repMax: 15, restSec: 90, zone: 'jambes',
    primary: ['ischios'], secondary: ['mollets'], equipment: 'Machine leg curl',
    steps: ['Règle le coussin juste au-dessus des talons.', 'Plie les genoux et amène les talons sous le siège.', 'Serre 1 seconde.', 'Remonte en 2 secondes.'],
    mistakes: ['Le mouvement est fait avec de l\'élan.', 'Les fesses décollent du siège.'],
  },
  'curl-biceps': {
    name: 'Curl biceps haltères', sets: 2, repMin: 10, repMax: 15, restSec: 90, zone: 'bras',
    primary: ['biceps'], secondary: [], equipment: 'Haltères',
    steps: ['Tiens-toi debout, les haltères le long du corps, les paumes vers l\'avant.', 'Garde les coudes collés au corps.',
      'Monte les haltères vers les épaules.', 'Redescends en 2 secondes, les bras presque tendus.'],
    mistakes: ['Le buste se balance pour aider.', 'Les coudes avancent devant le corps.'],
  },
  'planche': {
    name: 'Planche', sets: 3, repMin: 30, repMax: 60, restSec: 90, unit: 'sec', incrementKg: 0, zone: 'abdos',
    primary: ['abdos'], secondary: ['lombaires', 'epaules'], equipment: 'Tapis',
    steps: ['Pose les avant-bras au sol, les coudes sous les épaules.', 'Tends les jambes et monte sur la pointe des pieds.',
      'Garde une ligne droite de la tête aux talons.', 'Serre le ventre et les fessiers. Respire calmement.'],
    mistakes: ['Les hanches tombent vers le sol.', 'Les fesses montent trop haut.'],
  },
  // ---------- Séance B ----------
  'souleve-roumain': {
    name: 'Soulevé de terre roumain', sets: 3, repMin: 8, repMax: 10, restSec: 120, incrementKg: 5, zone: 'fessiers',
    primary: ['ischios', 'fessiers'], secondary: ['lombaires', 'dos'], equipment: 'Barre',
    steps: ['Tiens-toi debout, la barre contre les cuisses, les genoux un peu pliés.', 'Pousse les hanches vers l\'arrière. La barre glisse le long des jambes.',
      'Descends jusqu\'au milieu des tibias, le dos plat.', 'Remonte en poussant les hanches vers l\'avant.'],
    mistakes: ['Le dos s\'arrondit.', 'La barre s\'éloigne des jambes.', 'Les genoux plient comme dans un squat.'],
    beginnerSwap: 'leg-curl', painSwap: { dos: 'leg-curl' },
  },
  'developpe-incline': {
    name: 'Développé incliné haltères', sets: 3, repMin: 8, repMax: 12, restSec: 120, zone: 'pectoraux',
    primary: ['pectoraux'], secondary: ['epaules', 'triceps'], equipment: 'Banc incliné à 30° et haltères',
    steps: ['Allonge-toi sur le banc incliné, un haltère dans chaque main.', 'Place les haltères au niveau de la poitrine, les coudes à 45°.',
      'Pousse vers le haut et rapproche un peu les haltères.', 'Redescends en 2 secondes.'],
    mistakes: ['Le banc est trop incliné : les épaules font tout le travail.', 'Les haltères descendent trop vite.'],
    beginnerSwap: 'pec-machine', painSwap: { epaule: 'pec-machine' },
  },
  'tirage-horizontal': {
    name: 'Tirage horizontal poulie', sets: 3, repMin: 8, repMax: 12, restSec: 120, zone: 'dos',
    primary: ['dos'], secondary: ['biceps', 'lombaires'], equipment: 'Poulie basse avec poignée',
    steps: ['Assieds-toi, les pieds sur les cale-pieds, les genoux un peu pliés.', 'Garde le dos droit et la poitrine sortie.',
      'Tire la poignée vers le nombril et serre les omoplates.', 'Reviens en 2 secondes, les bras presque tendus.'],
    mistakes: ['Le buste se balance d\'avant en arrière.', 'Le dos s\'arrondit en fin de retour.'],
    painSwap: { dos: 'tirage-vertical' },
  },
  'fentes': {
    name: 'Fentes haltères', sets: 3, repMin: 10, repMax: 12, restSec: 120, zone: 'jambes',
    primary: ['quadriceps', 'fessiers'], secondary: ['ischios'], equipment: 'Haltères',
    steps: ['Tiens-toi debout, un haltère dans chaque main.', 'Fais un grand pas en avant.', 'Descends jusqu\'à ce que le genou arrière frôle le sol.',
      'Pousse sur le pied avant pour revenir.', 'Change de jambe à chaque répétition.'],
    mistakes: ['Le genou avant rentre vers l\'intérieur.', 'Le buste tombe vers l\'avant.', 'Le pas est trop court.'],
    beginnerSwap: 'presse', painSwap: { genou: 'hip-thrust' },
  },
  'elevations-laterales': {
    name: 'Élévations latérales', sets: 3, repMin: 12, repMax: 15, restSec: 90, zone: 'epaules',
    primary: ['epaules'], secondary: [], equipment: 'Haltères légers',
    steps: ['Tiens-toi debout, les haltères le long du corps.', 'Plie un peu les coudes.', 'Monte les bras sur les côtés jusqu\'à la hauteur des épaules.', 'Redescends en 2 secondes.'],
    mistakes: ['Les haltères sont trop lourds et le corps se balance.', 'Les mains montent plus haut que les coudes.'],
  },
  'triceps-poulie': {
    name: 'Extension triceps poulie', sets: 3, repMin: 10, repMax: 15, restSec: 90, zone: 'bras',
    primary: ['triceps'], secondary: [], equipment: 'Poulie haute avec barre',
    steps: ['Tiens-toi face à la poulie, les coudes collés au corps.', 'Pousse la barre vers le bas jusqu\'à tendre les bras.', 'Serre 1 seconde.', 'Remonte en 2 secondes jusqu\'à l\'angle droit.'],
    mistakes: ['Les coudes s\'écartent du corps.', 'Les épaules poussent à la place des triceps.'],
  },
  'mollets': {
    name: 'Mollets debout', sets: 3, repMin: 10, repMax: 15, restSec: 90, zone: 'mollets',
    primary: ['mollets'], secondary: [], equipment: 'Machine à mollets ou marche',
    steps: ['Pose l\'avant des pieds sur la marche, les talons dans le vide.', 'Descends les talons le plus bas possible.', 'Monte sur la pointe des pieds le plus haut possible.', 'Tiens 1 seconde en haut.'],
    mistakes: ['Le mouvement est trop court.', 'Les genoux plient pour aider.'],
  },
  // ---------- Séance C ----------
  'presse': {
    name: 'Presse à cuisses', sets: 3, repMin: 10, repMax: 12, restSec: 120, incrementKg: 5, zone: 'jambes',
    primary: ['quadriceps', 'fessiers'], secondary: ['ischios'], equipment: 'Presse à cuisses',
    steps: ['Assieds-toi, le dos et les fesses collés au siège.', 'Pose les pieds à la largeur des épaules, au milieu du plateau.',
      'Descends le plateau en 2 secondes jusqu\'à un angle droit aux genoux.', 'Pousse sans verrouiller les genoux en haut.'],
    mistakes: ['Les fesses décollent du siège en bas.', 'Les genoux se verrouillent bras tendus.', 'Les genoux rentrent vers l\'intérieur.'],
    painSwap: { genou: 'leg-curl' },
  },
  'tractions-assistees': {
    name: 'Tractions assistées', sets: 3, repMin: 6, repMax: 10, restSec: 120, unit: 'reps', incrementKg: 0, zone: 'dos',
    tip: 'Règle l\'aide de la machine pour rester entre 6 et 10 répétitions. Quand tu réussis 3 × 10, enlève un cran d\'aide.',
    primary: ['dos'], secondary: ['biceps'], equipment: 'Machine à tractions assistées',
    steps: ['Pose les genoux sur le coussin et prends les poignées larges.', 'Sors la poitrine.', 'Tire jusqu\'à ce que le menton passe la barre.', 'Redescends en 2 secondes, les bras presque tendus.'],
    mistakes: ['Le mouvement est fait à moitié.', 'Les épaules montent vers les oreilles.'],
    beginnerSwap: 'tirage-vertical', painSwap: { epaule: 'tirage-vertical' },
  },
  'pec-machine': {
    name: 'Pec machine', sets: 3, repMin: 10, repMax: 12, restSec: 120, zone: 'pectoraux',
    primary: ['pectoraux'], secondary: ['epaules'], equipment: 'Machine butterfly',
    steps: ['Règle le siège : les poignées sont à la hauteur de la poitrine.', 'Garde le dos collé au dossier et les coudes un peu pliés.',
      'Rapproche les poignées devant toi.', 'Serre 1 seconde, puis reviens en 2 secondes.'],
    mistakes: ['Les épaules avancent et quittent le dossier.', 'Les bras reviennent trop loin en arrière.'],
  },
  'hip-thrust': {
    name: 'Hip thrust', sets: 3, repMin: 8, repMax: 12, restSec: 120, incrementKg: 5, zone: 'fessiers',
    primary: ['fessiers'], secondary: ['ischios', 'quadriceps'], equipment: 'Banc et barre',
    steps: ['Appuie le haut du dos contre le banc, la barre sur les hanches.', 'Pose les pieds à plat, les genoux pliés.',
      'Monte les hanches jusqu\'à aligner les épaules, les hanches et les genoux.', 'Serre les fessiers 1 seconde, puis redescends.'],
    mistakes: ['Le bas du dos se creuse en haut.', 'Les pieds sont trop loin ou trop près : les tibias doivent être verticaux en haut.'],
  },
  'face-pull': {
    name: 'Face pull', sets: 3, repMin: 12, repMax: 15, restSec: 90, zone: 'epaules',
    primary: ['epaules'], secondary: ['dos'], equipment: 'Poulie haute avec corde',
    steps: ['Règle la poulie à la hauteur du visage et prends la corde.', 'Recule d\'un pas, les bras tendus.', 'Tire la corde vers le visage et écarte les mains.', 'Reviens en 2 secondes.'],
    mistakes: ['La charge est trop lourde et le corps part en arrière.', 'Les coudes descendent sous les épaules.'],
  },
  'curl-marteau': {
    name: 'Curl marteau', sets: 2, repMin: 10, repMax: 15, restSec: 90, zone: 'bras',
    primary: ['biceps'], secondary: [], equipment: 'Haltères',
    steps: ['Tiens les haltères le long du corps, les paumes face à face.', 'Garde les coudes collés au corps.', 'Monte les haltères sans tourner les poignets.', 'Redescends en 2 secondes.'],
    mistakes: ['Le buste se balance.', 'Les coudes avancent.'],
  },
  'triceps-corde': {
    name: 'Extension triceps corde', sets: 2, repMin: 10, repMax: 15, restSec: 90, zone: 'bras',
    primary: ['triceps'], secondary: [], equipment: 'Poulie haute avec corde',
    steps: ['Prends la corde, les coudes collés au corps.', 'Pousse vers le bas et écarte les mains en fin de mouvement.', 'Serre 1 seconde.', 'Remonte en 2 secondes.'],
    mistakes: ['Les coudes s\'écartent.', 'Le buste se penche sur la corde.'],
  },
  'releve-jambes': {
    name: 'Relevé de jambes', sets: 3, repMin: 8, repMax: 15, restSec: 90, unit: 'reps', incrementKg: 0, zone: 'abdos',
    primary: ['abdos'], secondary: [], equipment: 'Chaise romaine',
    steps: ['Pose les avant-bras sur les coussins, le dos contre le dossier.', 'Laisse les jambes pendre.', 'Monte les genoux vers la poitrine en enroulant le bassin.', 'Redescends en 2 secondes sans balancer.'],
    mistakes: ['Les jambes se balancent avec de l\'élan.', 'Le dos se décolle du dossier.'],
  },
  // ---------- Programme galbe ----------
  'abduction': {
    name: 'Abduction à la machine', sets: 2, repMin: 15, repMax: 20, restSec: 60, zone: 'fessiers',
    primary: ['fessiers'], secondary: [], equipment: 'Machine à abduction',
    steps: ['Assieds-toi, le dos contre le dossier. Pose l\'extérieur des genoux contre les coussins.', 'Écarte les genoux le plus loin possible.', 'Serre 1 seconde.', 'Reviens en 2 secondes sans laisser les poids se toucher.'],
    mistakes: ['Le dos se décolle du dossier.', 'Le retour est trop rapide.'],
    tip: 'Tu dois sentir le côté des fessiers.',
  },
  'extension-lombaire': {
    name: 'Extension au banc à 45°', sets: 2, repMin: 12, repMax: 15, restSec: 90, unit: 'reps', incrementKg: 0, zone: 'fessiers',
    primary: ['fessiers', 'lombaires'], secondary: ['ischios'], equipment: 'Banc à lombaires à 45°',
    steps: ['Règle le coussin sous le pli des hanches. Bloque les talons.', 'Croise les bras sur la poitrine et arrondis un peu le haut du dos.', 'Descends le buste en 2 secondes.', 'Remonte en serrant les fessiers. Arrête quand le corps est droit.'],
    mistakes: ['Le dos se cambre en haut du mouvement.', 'Le mouvement est fait avec de l\'élan.'],
    painSwap: { dos: 'abduction' },
  },
  'leg-extension': {
    name: 'Leg extension', sets: 2, repMin: 10, repMax: 15, restSec: 90, zone: 'jambes',
    primary: ['quadriceps'], secondary: [], equipment: 'Machine leg extension',
    steps: ['Règle le coussin sur le bas des tibias. Les genoux sont au bord du siège.', 'Tends les jambes sans décoller les fesses.', 'Serre les cuisses 1 seconde en haut.', 'Redescends en 2 secondes.'],
    mistakes: ['Les fesses décollent du siège.', 'Le poids retombe sans contrôle.'],
    painSwap: { genou: 'leg-curl' },
  },
};

export const EXERCISES: Record<string, Exercise> = Object.fromEntries(
  Object.entries(defs).map(([id, d]) => [id, { unit: 'kg', incrementKg: 2.5, restSec: 90, ...d, id } as Exercise]),
);
