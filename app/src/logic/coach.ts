import { EXERCISES, type Exercise } from '../data/exercises';
import type { Profile, WeighIn, WorkoutLog } from '../store/db';
import { targets } from './nutrition';

const DAY = 86_400_000;
const fr = (n: number, d = 1) => n.toFixed(d).replace('.', ',').replace(/,0$/, '');
const round25 = (kg: number) => Math.max(2.5, Math.round(kg / 2.5) * 2.5);

/** Repère prudent pour une première séance, en part du poids du corps [homme, femme], pour 8 à 12 répétitions.
 *  Squat, développé couché, soulevé : environ 60 % du 1RM « débutant » de StrengthLevel. Les autres lignes sont des estimations :
 *  les machines changent d'une salle à l'autre, donc la première série sert à régler. Haltères : poids d'UN haltère. */
const START: Record<string, [number, number]> = {
  'squat': [0.55, 0.3], 'developpe-couche': [0.4, 0.2], 'souleve-roumain': [0.5, 0.3], 'hip-thrust': [0.5, 0.4], 'presse': [0.9, 0.6],
  'leg-curl': [0.3, 0.2], 'leg-extension': [0.35, 0.25], 'mollets': [0.4, 0.3], 'abduction': [0.35, 0.35],
  'tirage-vertical': [0.45, 0.3], 'tirage-horizontal': [0.45, 0.3], 'pec-machine': [0.35, 0.2], 'face-pull': [0.18, 0.12],
  'triceps-poulie': [0.2, 0.12], 'triceps-corde': [0.18, 0.1],
  'developpe-incline': [0.14, 0.07], 'developpe-epaules': [0.1, 0.05], 'elevations-laterales': [0.05, 0.03], 'curl-biceps': [0.08, 0.04], 'curl-marteau': [0.08, 0.04], 'fentes': [0.1, 0.06],
};
/** Exercices lourds à barre libre : on garde 1 répétition en réserve. Tous les autres : dernière série jusqu'à l'échec. */
const NO_FAILURE = new Set(['squat', 'developpe-couche', 'souleve-roumain', 'hip-thrust', 'fentes']);
export const toFailure = (ex: Exercise) => ex.unit === 'kg' && !NO_FAILURE.has(ex.id);
export const PER_HAND = new Set(['developpe-incline', 'developpe-epaules', 'elevations-laterales', 'curl-biceps', 'curl-marteau', 'fentes']);
export function startKg(ex: Exercise, p: Profile): number | null {
  const s = START[ex.id];
  if (!s || ex.unit !== 'kg') return null;
  return round25(p.weightKg * s[p.sex === 'homme' ? 0 : 1] * (p.level === 'debutant' ? 1 : 1.25));
}

/** Lundi (0 h) de la semaine d'une date. */
export function monday(d: Date): number {
  const x = new Date(d.getFullYear(), d.getMonth(), d.getDate() - ((d.getDay() + 6) % 7));
  return x.getTime();
}
/** Nombre de semaines d'affilée avec 3 séances ou plus. La semaine en cours compte si elle est déjà complète. */
export function weekStreak(logs: WorkoutLog[], today = new Date()): number {
  const per = new Map<number, number>();
  for (const l of logs) { const k = monday(new Date(l.date)); per.set(k, (per.get(k) ?? 0) + 1); }
  let n = 0, w = monday(today);
  if ((per.get(w) ?? 0) >= 3) n++;
  for (;;) { const prev = monday(new Date(w - 3 * DAY)); if ((per.get(prev) ?? 0) < 3) break; n++; w = prev; }
  return n;
}
/** Semaines d'entraînement d'affilée (au moins 2 séances), semaine en cours comprise. */
export function trainedWeeks(logs: WorkoutLog[], today = new Date()): number {
  const per = new Map<number, number>();
  for (const l of logs) { const k = monday(new Date(l.date)); per.set(k, (per.get(k) ?? 0) + 1); }
  let n = 0, w = monday(today);
  if ((per.get(w) ?? 0) >= 1) n++;
  for (;;) { const prev = monday(new Date(w - 3 * DAY)); if ((per.get(prev) ?? 0) < 2) break; n++; w = prev; }
  return n;
}

/** Pente du poids en kg par semaine sur les 28 derniers jours (droite des moindres carrés). null s'il manque des pesées. */
export function weightTrend(weights: WeighIn[], today = new Date()): number | null {
  const w = weights.filter(x => today.getTime() - new Date(x.date).getTime() <= 28 * DAY).map(x => ({ t: new Date(x.date).getTime() / (7 * DAY), kg: x.kg }));
  if (w.length < 2) return null;
  const span = Math.max(...w.map(x => x.t)) - Math.min(...w.map(x => x.t));
  if (span < 6 / 7) return null;
  const mt = w.reduce((a, x) => a + x.t, 0) / w.length, mk = w.reduce((a, x) => a + x.kg, 0) / w.length;
  const den = w.reduce((a, x) => a + (x.t - mt) ** 2, 0);
  return w.reduce((a, x) => a + (x.t - mt) * (x.kg - mk), 0) / den;
}
export const currentKg = (p: Profile, weights: WeighIn[]) => weights.length ? [...weights].sort((a, b) => a.date.localeCompare(b.date)).at(-1)!.kg : p.weightKg;

/** Rythme visé en part du poids par semaine [min, max]. */
export const RATE: Record<Profile['goal'], [number, number]> = { muscle: [0.0025, 0.005], seche: [-0.01, -0.005], forme: [-0.0025, 0.0025], galbe: [-0.0025, 0.0025] };

export interface Fuel { kcal: number; delta: number; text: string; status: 'ok' | 'plus' | 'moins' | 'inconnu' }
/** Calories du jour, corrigées par la vraie courbe de poids. */
export function fuel(p: Profile, weights: WeighIn[], today = new Date()): Fuel {
  const kg = currentKg(p, weights), base = targets({ ...p, weightKg: kg }).kcal, tr = weightTrend(weights, today);
  if (tr === null) return { kcal: base, delta: 0, status: 'inconnu', text: 'Pèse-toi une fois par semaine, le matin à jeun. Avec 2 pesées, je règle tes calories.' };
  const [lo, hi] = RATE[p.goal], r = tr / kg;
  const per = `${tr >= 0 ? '+' : '−'}${fr(Math.abs(tr), 2)} kg par semaine`;
  if (r < lo) return { kcal: base + 150, delta: 150, status: 'plus', text: p.goal === 'seche' ? `Tu perds trop vite (${per}). Mange 150 kcal de plus pour garder ton muscle.` : `Ton poids ne monte pas assez (${per}). Mange 150 kcal de plus par jour.` };
  if (r > hi) return { kcal: base - 150, delta: -150, status: 'moins', text: p.goal === 'seche' ? `Ton poids ne baisse pas assez (${per}). Mange 150 kcal de moins par jour.` : `Ton poids monte trop vite (${per}). Mange 150 kcal de moins pour rester sec.` };
  return { kcal: base, delta: 0, status: 'ok', text: `Ton poids suit le bon rythme (${per}). Ne change rien.` };
}

/** Semaines pour atteindre le poids visé, au rythme moyen conseillé. null sans poids visé ou si le but va dans l'autre sens. */
export function etaWeeks(p: Profile, weights: WeighIn[]): number | null {
  if (!p.targetKg) return null;
  const kg = currentKg(p, weights), diff = p.targetKg - kg;
  if (Math.abs(diff) < 0.5) return 0;
  const rate = diff > 0 ? 0.00375 : 0.0075;
  if ((p.goal === 'seche' && diff > 0) || (p.goal === 'muscle' && diff < 0)) return null;
  return Math.ceil(Math.abs(diff) / (kg * rate));
}

/** Meilleur progrès de charge sur les 6 dernières semaines. */
export function bestGain(logs: WorkoutLog[], today = new Date()): { id: string; kg: number; weeks: number } | null {
  const first = new Map<string, { kg: number; t: number }>(), last = new Map<string, number>();
  for (const l of logs) {
    const t = new Date(l.date).getTime();
    if (today.getTime() - t > 42 * DAY) continue;
    for (const [id, sets] of Object.entries(l.entries)) {
      if (EXERCISES[id]?.unit !== 'kg') continue;
      const kg = Math.max(0, ...sets.filter(s => s.reps > 0).map(s => s.kg));
      if (kg <= 0) continue;
      if (!first.has(id)) first.set(id, { kg, t });
      last.set(id, kg);
    }
  }
  let best: { id: string; kg: number; weeks: number } | null = null;
  for (const [id, f] of first) {
    const gain = last.get(id)! - f.kg;
    if (gain > 0 && (!best || gain / f.kg > best.kg / first.get(best.id)!.kg)) best = { id, kg: gain, weeks: Math.max(1, Math.round((today.getTime() - f.t) / (7 * DAY))) };
  }
  return best;
}

export type AdviceKind = 'seance' | 'repos' | 'pesee' | 'calories' | 'proteines' | 'progres' | 'serie' | 'leger' | 'sommeil' | 'delai';
export interface Advice { kind: AdviceKind; title: string; text: string; tone: 'go' | 'info' | 'bravo' | 'alerte' }

/** Les conseils du jour, du plus utile au moins utile. Tout est calculé sur le téléphone. */
export function advise(p: Profile, logs: WorkoutLog[], weights: WeighIn[], today = new Date()): Advice[] {
  const out: Advice[] = [];
  const lastLog = logs.at(-1), since = lastLog ? Math.floor((new Date(today.toDateString()).getTime() - new Date(new Date(lastLog.date).toDateString()).getTime()) / DAY) : null;
  const thisWeek = logs.filter(l => monday(new Date(l.date)) === monday(today)).length;
  if (since === 0) out.push({ kind: 'repos', tone: 'bravo', title: 'Séance faite', text: 'Mange un repas avec des protéines dans les 2 heures et dors au moins 7 heures. Le muscle se construit au repos.' });
  else if (since === 1 && thisWeek < 3) out.push({ kind: 'repos', tone: 'info', title: 'Jour de repos', text: 'Tu t\'es entraîné hier. Marche 30 minutes aujourd\'hui et reviens demain.' });
  else if (thisWeek >= 3) out.push({ kind: 'repos', tone: 'bravo', title: 'Semaine complète', text: 'Tes 3 séances sont faites. Repose-toi jusqu\'à lundi.' });
  else if (since !== null && since >= 5) out.push({ kind: 'seance', tone: 'alerte', title: `${since} jours sans séance`, text: 'Reprends aujourd\'hui avec les mêmes poids. Une séance courte vaut mieux que pas de séance.' });
  else out.push({ kind: 'seance', tone: 'go', title: logs.length ? 'C\'est un jour de séance' : 'Ta première séance', text: logs.length ? `Il te reste ${3 - thisWeek} séance${3 - thisWeek > 1 ? 's' : ''} cette semaine.` : 'Prends des poids légers aujourd\'hui. Le but : apprendre le geste et noter tes poids.' });

  if (trainedWeeks(logs, today) >= 8) out.push({ kind: 'leger', tone: 'alerte', title: 'Semaine légère conseillée', text: '8 semaines d\'affilée : cette semaine, fais 1 série de moins par exercice. Tu repars plus fort ensuite.' });

  const lastW = [...weights].sort((a, b) => a.date.localeCompare(b.date)).at(-1);
  if (!lastW || today.getTime() - new Date(lastW.date).getTime() >= 7 * DAY) out.push({ kind: 'pesee', tone: 'go', title: 'Pèse-toi ce matin', text: 'Une pesée par semaine, à jeun. Je règle tes calories avec ta courbe.' });
  const f = fuel(p, weights, today);
  if (f.status !== 'inconnu') out.push({ kind: 'calories', tone: f.status === 'ok' ? 'bravo' : 'alerte', title: f.status === 'ok' ? `Reste à ${f.kcal} kcal` : `Passe à ${f.kcal} kcal par jour`, text: f.text });

  const g = bestGain(logs, today);
  if (g) out.push({ kind: 'progres', tone: 'bravo', title: `${EXERCISES[g.id].name} : +${fr(g.kg)} kg sur la barre`, text: `Ta charge a monté de ${fr(g.kg)} kg en ${g.weeks} semaine${g.weeks > 1 ? 's' : ''}. Continue comme ça.` });
  const st = weekStreak(logs, today);
  if (st >= 2) out.push({ kind: 'serie', tone: 'bravo', title: `${st} semaines complètes d'affilée`, text: 'La régularité fait le résultat. Garde tes 3 séances.' });

  const eta = etaWeeks(p, weights);
  if (eta !== null && eta > 0) out.push({ kind: 'delai', tone: 'info', title: `${fr(p.targetKg!)} kg dans environ ${eta} semaines`, text: 'C\'est un délai réaliste au rythme conseillé. Aller plus vite fait perdre du muscle ou prendre du gras.' });

  const kg = currentKg(p, weights);
  out.push({ kind: 'proteines', tone: 'info', title: `${Math.round(kg * 1.6)} g de protéines par jour`, text: `C'est 1,6 g par kilo. Répartis-les sur 3 ou 4 repas : environ ${Math.round(kg * 1.6 / 4 / 5) * 5} g par repas.` });
  out.push({ kind: 'sommeil', tone: 'info', title: 'Dors 7 à 9 heures', text: 'Le manque de sommeil freine le muscle et donne faim. Couche-toi à heure fixe les jours de séance.' });
  return out;
}
