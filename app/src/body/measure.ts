import type { Measures } from '../store/db';

/** Point en pixels (x vers la droite, y vers le bas) avec la confiance de MediaPipe. */
export interface Pt { x: number; y: number; visibility?: number }
export type MeasureResult = Measures | { error: 'personne' | 'coupe' };

const I = { earL: 7, earR: 8, shL: 11, shR: 12, elL: 13, elR: 14, wrL: 15, wrR: 16, hipL: 23, hipR: 24, knL: 25, knR: 26, ankL: 27, ankR: 28 };
const deg = (r: number) => (r * 180) / Math.PI;
const tilt = (a: Pt, b: Pt) => { const d = Math.abs(deg(Math.atan2(b.y - a.y, b.x - a.x))); return Math.min(d, 180 - d); };

export function measure(front: Pt[] | undefined, side?: Pt[]): MeasureResult {
  if (!front || front.length < 29) return { error: 'personne' };
  const need = [I.shL, I.shR, I.hipL, I.hipR, I.ankL, I.ankR];
  if (need.some(i => (front[i].visibility ?? 0) < 0.6)) return { error: 'coupe' };
  const sw = Math.hypot(front[I.shL].x - front[I.shR].x, front[I.shL].y - front[I.shR].y);
  const hw = Math.hypot(front[I.hipL].x - front[I.hipR].x, front[I.hipL].y - front[I.hipR].y);
  if (hw < 1e-6) return { error: 'coupe' };
  const m: Measures = {
    shoulderHipRatio: Math.round((sw / hw) * 100) / 100,
    shoulderTiltDeg: Math.round(tilt(front[I.shL], front[I.shR]) * 10) / 10,
    hipTiltDeg: Math.round(tilt(front[I.hipL], front[I.hipR]) * 10) / 10,
  };
  // proportions des membres : moyenne des deux côtés, seulement si les points sont bien vus
  const d = (a: number, b: number) => Math.hypot(front[a].x - front[b].x, front[a].y - front[b].y), ok = (...i: number[]) => i.every(k => (front[k].visibility ?? 0) >= 0.5);
  const r2 = (x: number) => Math.round(x * 100) / 100;
  const torso = (d(I.shL, I.hipL) + d(I.shR, I.hipR)) / 2;
  if (torso > 1e-6) {
    if (ok(I.knL, I.knR)) { const femur = (d(I.hipL, I.knL) + d(I.hipR, I.knR)) / 2; m.femurTorso = r2(femur / torso); if (femur > 1e-6) m.tibiaFemur = r2(((d(I.knL, I.ankL) + d(I.knR, I.ankR)) / 2) / femur); }
    if (ok(I.elL, I.elR, I.wrL, I.wrR)) m.armTorso = r2(((d(I.shL, I.elL) + d(I.elL, I.wrL)) + (d(I.shR, I.elR) + d(I.elR, I.wrR))) / 2 / torso);
  }
  if (side && side.length >= 29) {
    const vis = (i: number) => side[i].visibility ?? 0;
    const ear = vis(I.earL) >= vis(I.earR) ? side[I.earL] : side[I.earR];
    const sh = vis(I.shL) >= vis(I.shR) ? side[I.shL] : side[I.shR];
    if ((ear.visibility ?? 0) >= 0.5 && (sh.visibility ?? 0) >= 0.5 && sh.y > ear.y)
      m.headForwardDeg = Math.round(deg(Math.atan2(Math.abs(ear.x - sh.x), sh.y - ear.y)) * 10) / 10;
  }
  return m;
}
