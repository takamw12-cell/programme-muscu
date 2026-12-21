import { type PoseDef, v, lerp, rad, SIDES } from './types';
import { Props } from '../props';

const PULLEY = v(0, 0.56, 1.0), TILT = 0.5;            // cale-pieds penché de 0,5 rad vers la poulie
const ANKLE = v(0.16, 0.3, 0.41);

export const id = 'tirage-horizontal';
export const pose: PoseDef = {
  camera: { az: 138, swing: 18, height: 1.3, dist: 4.6, lookY: 0.6, lookZ: 0.15 },
  phases: [1.2, 0.5, 2.0, 0.7], effort: 'out',
  cues: ['<b>Tire</b> vers le nombril', '<b>Serre</b> les omoplates', '<b>Reviens</b> en 2 secondes', 'Dos <b>droit</b>, poitrine sortie'],
  pathOffset: v(0.45, 0, 0),
  setup: (p, rig) => {
    p.bench(0.4, -0.32, 0.6, 0.32);
    // la plaque passe sous les semelles : normale n, c = centre de la plaque
    const n = v(0, -Math.sin(TILT), Math.cos(TILT)), c = ANKLE.clone().addScaledVector(n, rig.len.ankleY + 0.02).add(v(0, 0.06, 0.03));
    p.box(0.52, 0.4, 0.04, 0, c.y, c.z, 'frame').rotation.x = TILT;
    p.box(0.3, 0.6, 0.16, 0, 0.3, 1.1, 'frame');                       // bloc de la poulie
    p.box(0.06, 0.06, 0.1, 0, PULLEY.y, PULLEY.z + 0.02, 'accent');
    return { handle: p.handle(0.46), cable: p.cable() };
  },
  apply(t, rig, s) {
    const c = rad(lerp(9, -4, t));
    rig.setHips(v(0, 0.5, -0.32), c * 0.7); rig.bendSpine(c * 0.3 - 0.1 * t); rig.head(-c);
    for (const [S, sg] of SIDES) rig.leg(S, v(sg * ANKLE.x, ANKLE.y, ANKLE.z), v(sg * 0.2, 1, 0), TILT - Math.PI / 2);
    const h = v(0, lerp(0.76, 0.72, t), lerp(0.33, -0.13, t));
    s.handle.position.copy(h); Props.stretch(s.cable, h, PULLEY);
    for (const [S, sg] of SIDES) rig.arm(S, h.clone().add(v(sg * 0.17, 0, 0)), v(sg * 0.45, -0.5, -1));
    return h;
  },
};
