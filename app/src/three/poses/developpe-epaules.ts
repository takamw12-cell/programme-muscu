import { type PoseDef, v, lerp, SIDES } from './types';

const H = 0.46; // hauteur du siège
export const id = 'developpe-epaules';
export const pose: PoseDef = {
  camera: { az: 32, swing: 20, height: 1.4, dist: 4.9, lookY: 0.95 },
  phases: [1.3, 0.3, 2.0, 0.7], effort: 'out',
  cues: ['<b>Pousse</b> au-dessus de la tête', 'Bras <b>presque tendus</b>', '<b>Redescends</b> en 2 secondes', 'Dos <b>contre le dossier</b>'],
  pathOffset: v(0.2, 0, 0),
  setup: p => {
    p.bench(H, 0.08, 0.5, 0.34);
    const back = p.box(0.3, 0.74, 0.07, 0, H + 0.36, -0.2); back.rotation.x = -0.1; // dossier presque droit
    p.box(0.06, H + 0.1, 0.06, 0, (H + 0.1) / 2, -0.27, 'frame');
    return { db: SIDES.map(() => p.dumbbell()) };
  },
  apply(t, rig, s) {
    const L = rig.len;
    rig.setHips(v(0, H + 0.085 + L.hipDrop, -0.03), -0.1); rig.bendSpine(0.02); rig.head(0.08);
    let mark = v();
    SIDES.forEach(([S, sg], i) => {
      rig.leg(S, v(sg * 0.2, L.ankleY, L.thigh + 0.02), v(sg * 0.25, 1, 0.6), 0, sg * 0.2);
      // des oreilles (coude sous le poignet) jusqu'au-dessus de la tête
      const grip = rig.shoulder(S).add(v(sg * lerp(0.25, 0.1, t), lerp(0.2, 0.6, t), lerp(0.1, 0.07, t)));
      rig.arm(S, grip, v(sg * 1, -0.8, 0.15));
      s.db[i].position.copy(grip);
      if (S === 'L') mark = grip;
    });
    return mark;
  },
};
