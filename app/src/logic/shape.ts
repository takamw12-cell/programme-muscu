import { createContext } from 'react';
import type { Measures, Profile } from '../store/db';

/** Forme du corps en 3D : facteurs appliqués au modèle anatomique (1 = modèle d'origine, mince). */
export interface BodyShape { arm: number; fore: number; thigh: number; calf: number; chestX: number; chestZ: number; midX: number; midZ: number; waistX: number; waistZ: number; hipsX: number; hipsZ: number; neck: number; /** 1 = brassière (profil femme) */ top: number }

/** Homme sportif : la forme par défaut (vignettes, questionnaire). */
export const SHAPE_H: BodyShape = { arm: 1, fore: 1, thigh: 1, calf: 1, chestX: 1, chestZ: 1, midX: 1, midZ: 1, waistX: 1, waistZ: 1, hipsX: 1, hipsZ: 1, neck: 1, top: 0 };
export const SHAPE_F: BodyShape = { arm: 1, fore: 1, thigh: 1, calf: 1, chestX: 1, chestZ: 1, midX: 1, midZ: 1, waistX: 1, waistZ: 1, hipsX: 1, hipsZ: 1, neck: 1, top: 1 };
/** Rapport épaules / hanches moyen lu par MediaPipe sur une personne (valeur proposée). */
const REF = { homme: 1.65, femme: 1.5 };
const clamp = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x));

/** La silhouette de la personne : sexe, corpulence (taille et poids), carrure mesurée sur sa photo. Ce n'est pas un scan. */
export function shapeFor(p?: Pick<Profile, 'sex' | 'heightCm' | 'weightKg'>, m?: Measures): BodyShape {
  if (!p) return SHAPE_H;
  const base = p.sex === 'femme' ? SHAPE_F : SHAPE_H, bmi = p.weightKg / (p.heightCm / 100) ** 2;
  const ref = p.sex === 'femme' ? 21.5 : 23.5;
  const g = clamp(1 + (bmi - ref) * 0.022, 0.9, 1.3), belly = clamp(1 + (bmi - ref) * 0.035, 0.92, 1.45);
  const sh = m ? clamp(m.shoulderHipRatio / REF[p.sex], 0.9, 1.14) : 1;
  return {
    arm: base.arm * g, fore: base.fore * g, thigh: base.thigh * g, calf: base.calf * g,
    chestX: base.chestX * sh * clamp(g, 0.97, 1.12), chestZ: base.chestZ * g, midX: base.midX * clamp(belly, 0.95, 1.3), midZ: base.midZ * belly,
    waistX: base.waistX * clamp(belly, 0.95, 1.35), waistZ: base.waistZ * belly, hipsX: base.hipsX * clamp(g, 0.95, 1.2) / Math.sqrt(sh), hipsZ: base.hipsZ * g, neck: base.neck * clamp(g, 0.95, 1.15), top: base.top,
  };
}
export const ShapeContext = createContext<BodyShape>(SHAPE_H);
