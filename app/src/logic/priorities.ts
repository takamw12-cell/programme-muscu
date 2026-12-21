import type { Zone } from '../data/exercises';
import type { Measures, Profile } from '../store/db';

export interface Priority { zone: Zone; reason: string }

const STYLE: Record<Profile['style'], { zones: Zone[]; why: string }> = {
  v: { zones: ['epaules', 'dos'], why: 'Carrure en V : des épaules et un dos plus larges.' },
  massif: { zones: ['pectoraux', 'jambes'], why: 'Corps massif : plus de volume sur la poitrine et les jambes.' },
  sec: { zones: ['abdos', 'jambes'], why: 'Corps sec et dessiné : des abdominaux et des jambes bien tracés.' },
};

/** 2 ou 3 zones : d'abord celles que la personne juge faibles, puis celles de son style. */
export function priorities(p: Profile, m?: Measures): Priority[] {
  const out: Priority[] = [];
  const add = (zone: Zone, reason: string) => { if (out.length < 3 && !out.some(o => o.zone === zone)) out.push({ zone, reason }); };
  for (const z of p.weakZones) add(z, 'Tu as dit que cette zone est en retard.');
  const s = STYLE[p.style];
  for (const z of s.zones) {
    let why = s.why;
    if (m && p.style === 'v' && z === 'epaules') why += ` Rapport épaules / hanches mesuré sur ta photo : ${m.shoulderHipRatio.toFixed(2).replace('.', ',')}.`;
    add(z, why);
  }
  return out;
}

/** Notes neutres de posture : jamais un diagnostic, et elles ne changent pas les zones. */
export function postureNotes(m: Measures): string[] {
  const n: string[] = [];
  if (m.shoulderTiltDeg > 3) n.push('Une épaule est un peu plus haute que l\'autre sur la photo. Fais bien la mobilité des épaules avant la séance.');
  if (m.hipTiltDeg > 3) n.push('Ton bassin penche un peu sur la photo. Fais bien la mobilité des hanches avant la séance.');
  if ((m.headForwardDeg ?? 0) > 15) n.push('Ta tête avance un peu sur la photo de profil. Le face pull et le tirage aident à redresser le haut du dos.');
  if (n.length) n.push('Ce n\'est pas un avis médical. Si tu as une douleur qui dure, vois un médecin.');
  return n;
}
