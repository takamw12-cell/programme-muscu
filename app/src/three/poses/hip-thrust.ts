import { type PoseDef, v, lerp, rad, SIDES, mid } from './types';

export const id = 'hip-thrust';
const BENCH = 0.42, EDGE = -0.5, SCAP = 0.45;   // hauteur du banc, bord avant, distance bassin -> omoplates
export const pose: PoseDef = {
  camera: { az: 128, swing: 16, height: 1.15, dist: 4.4, lookY: 0.48, lookZ: -0.05 },
  phases: [1.2, 1.0, 2.0, 0.6], effort: 'out',
  cues: ['<b>Monte</b> les hanches', '<b>Serre</b> les fessiers 1 seconde', '<b>Redescends</b> sans creuser le dos', 'Tibias <b>verticaux</b> en haut'],
  pathOffset: v(1.05, 0, 0),
  setup(p) {
    const bench = p.bench(BENCH, EDGE - 0.19, 0.38, 1.15);
    return { bench, bar: p.barbell(0.16, 1.9) };
  },
  apply(t, rig, s) {
    const L = rig.len, a = rad(lerp(40, -5, t));   // en haut : épaules, hanches et genoux alignés          // angle du buste sous l'horizontale
    // les omoplates pivotent sur le bord du banc
    const pivot = v(0, BENCH + 0.1, EDGE - 0.07);
    const hips = pivot.clone().add(v(0, -Math.sin(a), Math.cos(a)).multiplyScalar(SCAP));
    rig.setHips(hips, a - Math.PI / 2); rig.bendSpine(lerp(0.3, 0.1, t)); rig.head(lerp(0.5, 0.35, t));
    // pieds fixes : tibias verticaux en haut du mouvement
    const footZ = pivot.z + SCAP + L.thigh * 0.98;
    for (const [S, sg] of SIDES) rig.leg(S, v(sg * 0.2, L.ankleY, footZ), v(sg * 0.25, 1, 0.2), 0, sg * 0.2);
    // barre dans le pli des hanches
    const n = v(0, Math.cos(a), Math.sin(a));
    const bar = mid(rig.hipJoint('L'), rig.hipJoint('R')).addScaledVector(n, 0.155).add(v(0, 0, 0.02));
    s.bar.position.copy(bar);
    for (const [S, sg] of SIDES) rig.arm(S, bar.clone().add(v(sg * 0.36, 0, 0)), v(sg * 1, 0.1, -0.3));
    return bar;
  },
};
