export type SessionId = 'A' | 'B' | 'C';

export const SESSIONS: Record<SessionId, string[]> = {
  A: ['squat', 'developpe-couche', 'tirage-vertical', 'developpe-epaules', 'leg-curl', 'curl-biceps', 'planche'],
  B: ['souleve-roumain', 'developpe-incline', 'tirage-horizontal', 'fentes', 'elevations-laterales', 'triceps-poulie', 'mollets'],
  C: ['presse', 'tractions-assistees', 'pec-machine', 'hip-thrust', 'face-pull', 'curl-marteau', 'triceps-corde', 'releve-jambes'],
};

export const SESSION_TITLE: Record<SessionId, string> = {
  A: 'Séance A : squat et poussée', B: 'Séance B : chaîne arrière et épaules', C: 'Séance C : presse et tirage',
};

/** Programme « galbe » : fessiers et jambes d'abord, haut du corps complet. Même règles de progression. */
export const SESSIONS_GALBE: Record<SessionId, string[]> = {
  A: ['hip-thrust', 'tirage-vertical', 'squat', 'developpe-incline', 'leg-curl', 'elevations-laterales', 'planche'],
  B: ['souleve-roumain', 'tirage-horizontal', 'fentes', 'developpe-epaules', 'abduction', 'face-pull', 'releve-jambes'],
  C: ['presse', 'hip-thrust', 'tractions-assistees', 'pec-machine', 'extension-lombaire', 'leg-extension', 'mollets'],
};
/** Femme, prise de muscle sur tout le corps : la base galbe avec plus de haut du corps. */
export const SESSIONS_F_MUSCLE: Record<SessionId, string[]> = {
  A: SESSIONS_GALBE.A,
  B: ['souleve-roumain', 'tirage-horizontal', 'fentes', 'developpe-epaules', 'curl-biceps', 'face-pull', 'releve-jambes'],
  C: ['presse', 'hip-thrust', 'tractions-assistees', 'developpe-couche', 'triceps-poulie', 'leg-extension', 'mollets'],
};
export const SESSION_TITLE_GALBE: Record<SessionId, string> = {
  A: 'Séance A : fessiers et dos', B: 'Séance B : arrière des cuisses et épaules', C: 'Séance C : jambes et fessiers',
};
export type ProgramKey = 'std' | 'galbe' | 'f-muscle';
export const programKey = (p: { sex: 'homme' | 'femme'; goal: string }): ProgramKey =>
  p.goal === 'galbe' ? 'galbe' : p.sex === 'femme' ? (p.goal === 'muscle' ? 'f-muscle' : 'galbe') : 'std';
export const sessionsFor = (p: { sex: 'homme' | 'femme'; goal: string }) => {
  const k = programKey(p);
  return { key: k, sessions: k === 'std' ? SESSIONS : k === 'galbe' ? SESSIONS_GALBE : SESSIONS_F_MUSCLE, titles: k === 'std' ? SESSION_TITLE : SESSION_TITLE_GALBE, mapPrefix: k === 'std' ? 'seance-' : 'seance-g' };
};

export const MOBILITY = [
  { name: 'Cercles de hanches', detail: '10 de chaque côté' },
  { name: 'Squat profond tenu', detail: '2 × 20 secondes' },
  { name: 'Cercles d\'épaules avec les bras', detail: '10 vers l\'avant, 10 vers l\'arrière' },
  { name: 'Chat-vache pour le dos', detail: '10 lents' },
  { name: 'Genou vers le mur pour les chevilles', detail: '10 de chaque côté' },
];

export const CARDIO: Record<SessionId, { name: string; detail: string }> = {
  A: { name: 'Cardio doux', detail: '12 min de vélo ou de marche inclinée. Tu peux encore parler.' },
  B: { name: 'Cardio en intervalles', detail: 'Rameur ou vélo : 30 s rapide, 60 s lent, 8 fois.' },
  C: { name: 'Cardio au choix', detail: '10 à 12 min sur l\'appareil que tu préfères.' },
};
