import type { Profile } from '../store/db';

export interface Targets { kcal: number; maintenance: number; proteinG: [number, number]; note: string }

/** Mifflin-St Jeor × 1,55 (3 séances par semaine et marche). */
export function targets(p: Profile): Targets {
  const bmr = 10 * p.weightKg + 6.25 * p.heightCm - 5 * p.age + (p.sex === 'homme' ? 5 : -161);
  const maintenance = bmr * 1.55;
  const k = p.goal === 'muscle' ? 1.12 : p.goal === 'seche' ? 0.82 : p.goal === 'galbe' ? 1.05 : 1;
  const note = p.goal === 'muscle' ? 'Prise de muscle : environ 12 % au-dessus de ton entretien. Vise +0,25 à +0,5 % de ton poids par semaine.'
    : p.goal === 'seche' ? 'Perte de graisse : environ 18 % sous ton entretien. Vise −0,5 à −0,7 % de ton poids par semaine.'
      : p.goal === 'galbe' ? 'Galbe : environ 5 % au-dessus de ton entretien. Le muscle se construit, le poids bouge peu.'
        : 'Forme : tu manges à ton entretien.';
  return { kcal: Math.round(maintenance * k), maintenance: Math.round(maintenance), proteinG: [Math.round(p.weightKg * 1.6), Math.round(p.weightKg * 2)], note };
}
