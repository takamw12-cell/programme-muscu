import type { Profile } from '../store/db';

export interface Complement { id: 'creatine' | 'proteine' | 'eau' | 'cafe' | 'apres'; title: string; dose: string; text: string; when: string; caution?: string; optional: boolean }

const r5 = (n: number) => Math.round(n / 5) * 5;
const fr = (n: number) => n.toFixed(1).replace('.', ',').replace(/,0$/, '');

/** Créatine, protéines en poudre et boissons, dosées selon le poids du corps, le but et le régime.
 *  Sources : positions de l'ISSN sur la créatine (2017), les protéines (2017) et la caféine (2021).
 *  Ce sont des repères généraux pour un adulte en bonne santé, pas un avis médical. */
export function complements(p: Profile, kg = p.weightKg, proteinFromFoodG?: number): Complement[] {
  const out: Complement[] = [], adult = p.age >= 18;
  // créatine : 3 à 5 g par jour, tous les jours ; 5 g au-dessus de 85 kg
  const crea = kg >= 85 ? 5 : kg >= 60 ? 4 : 3;
  if (adult && p.goal !== 'forme') out.push({
    id: 'creatine', optional: true, title: 'Créatine monohydrate', dose: `${crea} g par jour`, when: 'Chaque jour, à l\'heure que tu veux. Avec un repas ou après la séance.',
    text: p.goal === 'seche' ? 'Elle t\'aide à garder ta force pendant la perte de gras. Prends la forme simple « monohydrate ».' : 'C\'est le complément le mieux prouvé pour la force et le muscle. Prends la forme simple « monohydrate », sans phase de charge.',
    caution: 'Bois plus d\'eau. Le poids peut monter de 1 kg (eau dans le muscle). Si tu as un problème de reins, demande d\'abord à ton médecin.',
  });
  // protéines : 1,6 g/kg par jour ; la poudre ne sert qu'à combler ce que les repas ne donnent pas
  const target = Math.round(kg * 1.6), perMeal = r5(Math.min(40, Math.max(20, kg * 0.4)));
  const gap = proteinFromFoodG === undefined ? null : Math.max(0, target - proteinFromFoodG);
  const kind = p.diet === 'vegetarien' ? 'une protéine végétale (pois, soja)' : p.diet === 'sans-lactose' ? 'un isolat de whey sans lactose ou une protéine végétale' : p.diet === 'halal' ? 'une whey certifiée halal' : 'une whey simple';
  out.push({
    id: 'proteine', optional: true, title: 'Protéine en poudre', dose: gap !== null && gap < 15 ? 'Pas nécessaire' : `1 dose de ${perMeal} g de protéines`,
    when: 'Après la séance, ou au repas le plus pauvre en protéines.',
    text: gap !== null && gap < 15 ? `Tes repas couvrent déjà tes ${target} g par jour. Garde ton argent.` : `Ton but : ${target} g de protéines par jour. Si tes repas n'y arrivent pas, ajoute ${kind}. C'est de la nourriture, pas un produit magique.`,
  });
  // eau : environ 35 ml par kilo, plus 0,5 l par heure de séance
  const litres = Math.round((kg * 0.035 + 0.5) * 2) / 2;
  out.push({ id: 'eau', optional: false, title: 'Eau', dose: `${fr(litres)} litres par jour`, when: 'Tout au long de la journée. 0,5 litre pendant la séance.', text: 'Urine jaune clair : tu bois assez. Jaune foncé : bois plus.' });
  // caféine : 3 mg par kilo avant la séance, au plus 200 mg ici ; un café filtre ≈ 90 mg
  const caf = Math.min(200, r5(kg * 3)), cups = Math.max(1, Math.round(caf / 90));
  if (adult) out.push({
    id: 'cafe', optional: true, title: 'Café avant la séance', dose: `${cups} tasse${cups > 1 ? 's' : ''} (environ ${caf} mg de caféine)`, when: '30 à 45 minutes avant la séance. Pas après 16 heures.',
    text: 'Le café simple suffit. Les boissons « pre-workout » coûtent cher et n\'apportent rien de plus.', caution: 'Évite-le si tu dors mal, si tu as le cœur qui s\'emballe, ou si tu es enceinte.',
  });
  out.push({
    id: 'apres', optional: false, title: p.goal === 'seche' ? 'Boissons en perte de gras' : 'Après la séance', when: p.goal === 'seche' ? 'Toute la journée.' : 'Dans les 2 heures après la séance.',
    dose: p.goal === 'seche' ? 'Eau, thé, café sans sucre' : p.diet === 'sans-lactose' || p.diet === 'vegetarien' ? '300 ml de lait de soja + 1 banane' : '300 ml de lait + 1 banane',
    text: p.goal === 'seche' ? 'Les sodas et les jus apportent beaucoup de sucre sans caler. Un soda de 33 cl = environ 140 kcal.' : 'Des protéines et des glucides simples : le muscle récupère mieux. Un vrai repas fait aussi l\'affaire.',
  });
  return out;
}
