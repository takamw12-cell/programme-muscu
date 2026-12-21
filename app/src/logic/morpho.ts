import type { Measures, Profile } from '../store/db';

/** Repères de proportions lus par MediaPipe sur une photo de face. Ce sont des seuils proposés, pas des normes médicales :
 *  la photo donne une indication, que la personne confirme à la salle. */
export const SEUILS = { femurLong: 0.93, femurCourt: 0.78, brasLong: 1.22, brasCourt: 1.06, epaulesLarges: 1.8, epaulesEtroites: 1.5 };

export interface Trait { id: 'cuisses' | 'bras' | 'epaules' | 'corpulence'; label: string; detail: string }
export interface Conseil { ex: string; kind: 'ideal' | 'adapter'; text: string }
export interface Morpho { traits: Trait[]; conseils: Conseil[]; fromPhoto: boolean }

const bmi = (p: Pick<Profile, 'heightCm' | 'weightKg'>) => p.weightKg / (p.heightCm / 100) ** 2;

/** Ce que la morphologie et le but changent dans le choix et l'exécution des exercices. */
export function morpho(p: Profile, m?: Measures): Morpho {
  const traits: Trait[] = [], c: Conseil[] = [], add = (ex: string, kind: Conseil['kind'], text: string) => { if (!c.some(x => x.ex === ex)) c.push({ ex, kind, text }); };
  const f = m?.femurTorso, a = m?.armTorso, s = m?.shoulderHipRatio, b = bmi(p);

  if (f !== undefined) {
    if (f >= SEUILS.femurLong) {
      traits.push({ id: 'cuisses', label: 'Cuisses longues', detail: 'Au squat, ton buste penche plus vers l\'avant.' });
      add('presse', 'ideal', 'Cuisses longues : la presse charge tes cuisses sans fatiguer ton dos.');
      add('squat', 'adapter', 'Écarte un peu plus les pieds et mets une cale de 2 cm sous les talons. Ton buste reste plus droit.');
      add('hip-thrust', 'ideal', 'Très bon pour tes fessiers : la longueur des cuisses ne gêne pas ici.');
      add('fentes', 'ideal', 'Fais un grand pas : tes fessiers travaillent plus.');
    } else if (f <= SEUILS.femurCourt) {
      traits.push({ id: 'cuisses', label: 'Cuisses courtes', detail: 'Le squat te convient très bien.' });
      add('squat', 'ideal', 'Cuisses courtes : ton buste reste droit. Descends bas, c\'est ton exercice fort.');
      add('souleve-roumain', 'adapter', 'Descends la barre jusqu\'au milieu des tibias pour bien étirer l\'arrière des cuisses.');
    } else traits.push({ id: 'cuisses', label: 'Cuisses moyennes', detail: 'Squat et presse te conviennent.' });
  }
  if (a !== undefined) {
    if (a >= SEUILS.brasLong) {
      traits.push({ id: 'bras', label: 'Bras longs', detail: 'La barre fait plus de chemin au développé couché.' });
      add('developpe-incline', 'ideal', 'Bras longs : les haltères suivent ton épaule mieux que la barre.');
      add('developpe-couche', 'adapter', 'Garde les coudes à 45° du corps et ne rebondis pas. Si l\'épaule tire, passe aux haltères.');
      add('souleve-roumain', 'ideal', 'Bras longs : tu atteins la barre sans arrondir le dos. C\'est un point fort.');
      add('curl-biceps', 'adapter', 'Monte en 2 secondes et descends en 3 : tes bras longs ont besoin de plus de contrôle.');
    } else if (a <= SEUILS.brasCourt) {
      traits.push({ id: 'bras', label: 'Bras courts', detail: 'Le développé couché te convient très bien.' });
      add('developpe-couche', 'ideal', 'Bras courts : la barre fait peu de chemin. C\'est ton exercice fort.');
      add('tirage-vertical', 'adapter', 'Tends bien les bras en haut pour étirer le dos sur toute la course.');
    } else traits.push({ id: 'bras', label: 'Bras moyens', detail: 'Barre et haltères te conviennent.' });
  }
  if (s !== undefined) {
    if (s <= SEUILS.epaulesEtroites) {
      traits.push({ id: 'epaules', label: 'Épaules étroites', detail: 'Les épaules et le dos élargissent la carrure.' });
      add('elevations-laterales', 'ideal', 'Épaules étroites : cet exercice élargit ta carrure. Ne le saute jamais.');
      add('tirage-vertical', 'ideal', 'Prise large : le dos s\'élargit et la taille paraît plus fine.');
    } else if (s >= SEUILS.epaulesLarges) traits.push({ id: 'epaules', label: 'Épaules larges', detail: 'Ta carrure est déjà un point fort.' });
    else traits.push({ id: 'epaules', label: 'Épaules moyennes', detail: 'Carrure équilibrée.' });
  }
  if (b >= 30) {
    traits.push({ id: 'corpulence', label: 'Corpulence forte', detail: 'On ménage les genoux et le dos au début.' });
    add('presse', 'ideal', 'Le siège porte ton dos : tu charges les jambes en sécurité.');
    add('fentes', 'adapter', 'Commence sans haltères, la main sur un appui. Ajoute du poids quand le genou est stable.');
    add('planche', 'adapter', 'Fais des tenues de 15 à 20 secondes, plusieurs fois, plutôt qu\'une longue tenue.');
  } else if (b < 19.5) traits.push({ id: 'corpulence', label: 'Corpulence fine', detail: 'Mange assez : le muscle ne se construit pas sans surplus.' });

  // le but
  if (p.goal === 'galbe') { add('hip-thrust', 'ideal', 'Ton exercice numéro 1 pour les fessiers. Monte la charge dès que tu réussis toutes les séries.'); add('abduction', 'ideal', 'Il arrondit le côté des fessiers. Tiens 1 seconde genoux écartés.'); }
  if (p.goal === 'muscle') { add('developpe-incline', 'ideal', 'Descends bien les haltères : le muscle grandit plus quand il travaille étiré.'); add('souleve-roumain', 'ideal', 'L\'arrière des cuisses travaille étiré : très efficace pour la masse.'); }
  if (p.goal === 'seche') add('squat', 'ideal', 'En perte de gras, garde tes charges lourdes : c\'est ce qui protège ton muscle.');
  if (p.style === 'v' && p.sex === 'homme') add('elevations-laterales', 'ideal', 'Pour la carrure en V, les épaules larges comptent le plus.');
  return { traits, conseils: c, fromPhoto: f !== undefined || a !== undefined || s !== undefined };
}
/** Le conseil personnel pour un exercice, s'il y en a un. */
export const conseilFor = (mo: Morpho, ex: string) => mo.conseils.find(c => c.ex === ex);
