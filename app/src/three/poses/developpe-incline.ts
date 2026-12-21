import { type PoseDef, v, lerp, rad, SIDES } from './types';

const INC = rad(30);                                   // dossier à 30° de l'horizontale
const DIR = v(0, Math.sin(INC), -Math.cos(INC));       // du bassin vers la tête
const N = v(0, Math.cos(INC), Math.sin(INC));          // sort de la poitrine
const HIPS = v(0, 0.53, 0.12);

export const id = 'developpe-incline';
export const pose: PoseDef = {
  camera: { az: 38, swing: 20, height: 1.7, dist: 5.5, lookY: 0.7, lookZ: -0.1 },
  phases: [1.2, 0.3, 2.0, 0.7], effort: 'out',
  cues: ['<b>Pousse</b> vers le haut', 'Haltères <b>rapprochés</b>', '<b>Redescends</b> en 2 secondes', 'Coudes à <b>45°</b>'],
  pathOffset: v(0.3, 0, 0),
  setup: p => {
    p.box(0.3, 0.07, 0.4, 0, HIPS.y - 0.135, HIPS.z + 0.1);                         // assise
    const c = HIPS.clone().addScaledVector(DIR, 0.5).addScaledVector(N, -0.145);
    p.box(0.3, 0.07, 1.0, c.x, c.y, c.z).rotation.x = INC;                          // dossier
    p.box(0.26, HIPS.y - 0.17, 0.06, 0, (HIPS.y - 0.17) / 2, HIPS.z + 0.2, 'frame');
    p.box(0.26, 0.74, 0.06, 0, 0.37, -0.62, 'frame');
    p.box(0.08, 0.05, 0.9, 0, 0.025, -0.2, 'frame');
    return { L: p.dumbbell(), R: p.dumbbell() };
  },
  apply(t, rig, s) {
    const L = rig.len;
    rig.setHips(HIPS, INC - Math.PI / 2); rig.bendSpine(0); rig.head(0.15);
    for (const [S, sg] of SIDES) rig.leg(S, v(sg * 0.25, L.ankleY, HIPS.z + 0.48), v(sg * 0.35, 1, 0.3), 0, sg * 0.3);
    let out = v();
    for (const [S, sg] of SIDES) {
      const sh = rig.shoulder(S);
      // bas : avant-bras vertical, coude à 45° du buste ; haut : bras tendu au-dessus de l'épaule
      const low = sh.clone().add(v(sg * 0.2, 0.12, 0.15)), high = sh.clone().add(v(sg * -0.02, 0.6, 0.03));
      const g = low.lerp(high, t);
      rig.arm(S, g, v(sg * 1, -0.7, 0.5));
      s[S].position.copy(g); s[S].rotation.y = sg * lerp(0.3, 0.1, t);
      if (S === 'L') out = g;
    }
    return out;
  },
};
