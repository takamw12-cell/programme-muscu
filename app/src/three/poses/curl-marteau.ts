import { type PoseDef, v, lerp, rad, SIDES } from './types';

export const id = 'curl-marteau';
export const pose: PoseDef = {
  camera: { az: 38, swing: 20, height: 1.35, dist: 5.0, lookY: 0.82 },
  phases: [1.2, 0.5, 2.0, 0.6], effort: 'out',
  cues: ['<b>Monte</b> sans tourner les poignets', '<b>Serre</b> le biceps', '<b>Redescends</b> en 2 secondes', 'Coudes <b>collés au corps</b>'],
  pathOffset: v(0.55, 0, 0),
  setup: p => ({ db: SIDES.map(() => p.dumbbell()) }),
  apply(t, rig, s) {
    const L = rig.len, a = rad(lerp(8, 128, t));
    rig.setHips(v(0, L.hipY, 0), 0); rig.bendSpine(-0.03); rig.head(0);
    for (const [S, sg] of SIDES) rig.leg(S, v(sg * 0.14, L.ankleY, 0), v(sg * 0.2, 0, 1), 0, sg * 0.2);
    let track = v();
    SIDES.forEach(([S, sg], i) => {
      // coude fixe, collé au corps ; l'avant-bras tourne dans le plan sagittal
      const elbow = rig.shoulder(S).add(v(sg * 0.06, -L.upperArm, -0.01));
      const grip = elbow.clone().add(v(0, -Math.cos(a), Math.sin(a)).multiplyScalar(L.foreArm + 0.075));
      rig.arm(S, grip, v(sg * 0.2, -1, -0.25), 1, 'neutre');
      // prise neutre : le manche reste perpendiculaire à l'avant-bras, dans le plan sagittal
      s.db[i].position.copy(grip);
      s.db[i].quaternion.setFromUnitVectors(v(1, 0, 0), v(0, Math.sin(a), Math.cos(a)));
      if (sg > 0) track = grip;
    });
    return track;
  },
};
