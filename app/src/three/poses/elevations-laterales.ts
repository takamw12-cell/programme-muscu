import { type PoseDef, v, lerp, rad, SIDES } from './types';

export const id = 'elevations-laterales';
export const pose: PoseDef = {
  camera: { az: 24, swing: 18, height: 1.5, dist: 5.2, lookY: 0.95 },
  phases: [1.2, 0.4, 2.0, 0.7], effort: 'out',
  cues: ['<b>Monte</b> les bras sur les côtés', 'Mains à hauteur des <b>épaules</b>', '<b>Redescends</b> en 2 secondes', 'Coudes un peu <b>pliés</b>'],
  setup: p => ({ L: p.dumbbell(), R: p.dumbbell() }),
  apply(t, rig, s) {
    const L = rig.len, r = (L.upperArm + L.foreArm + 0.075) * 0.94, a = rad(lerp(9, 86, t));
    rig.setHips(v(0, L.hipY - 0.008, 0), 0.03); rig.bendSpine(0); rig.head(0);
    for (const [S, sg] of SIDES) rig.leg(S, v(sg * 0.14, L.ankleY, 0), v(sg * 0.2, 0, 1), 0, sg * 0.2);
    let out = v();
    for (const [S, sg] of SIDES) {
      // la main tourne autour de l'épaule, un peu en avant du corps ; le coude pointe vers l'arrière
      const g = rig.shoulder(S).add(v(sg * (0.05 * (1 - t) + r * Math.sin(a)), -r * Math.cos(a), 0.1));
      rig.arm(S, g, v(0, 0.35 * t, -1), 1, v(0, 0, -1));
      s[S].position.copy(g); s[S].rotation.y = Math.PI / 2;
      if (S === 'L') out = g;
    }
    return out;
  },
};
