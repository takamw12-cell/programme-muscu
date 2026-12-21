import { type PoseDef, v, lerp, rad, SIDES, mid } from './types';
import { Props } from '../props';

const PULLEY = v(0, 2.0, 0.5);

export const id = 'triceps-poulie';
export const pose: PoseDef = {
  camera: { az: 112, swing: 18, height: 1.4, dist: 5.4, lookY: 1.02, lookZ: 0.2 },
  phases: [1.1, 0.8, 2.0, 0.6], effort: 'out',
  cues: ['<b>Pousse</b> la barre vers le bas', '<b>Serre</b> 1 seconde, bras tendus', '<b>Remonte</b> en 2 secondes', 'Coudes <b>collés</b> au corps'],
  pathOffset: v(0.4, 0, 0),
  setup: p => {
    p.post(0, 0.9, 2.1); p.box(0.5, 0.05, 0.4, 0, 0.025, 0.9, 'frame');
    p.box(0.06, 0.06, 0.46, 0, 2.07, 0.7, 'frame'); p.box(0.05, 0.08, 0.08, 0, PULLEY.y + 0.02, PULLEY.z, 'accent');
    return { handle: p.handle(0.44), cable: p.cable() };
  },
  apply(t, rig, s) {
    const L = rig.len, a = rad(lerp(2, 74, t)), r = L.foreArm + 0.07;
    rig.setHips(v(0, L.hipY - 0.015, -0.12), 0.17); rig.bendSpine(0.08); rig.head(-0.02);
    for (const [S, sg] of SIDES) rig.leg(S, v(sg * 0.14, L.ankleY, 0), v(sg * 0.2, 0, 1), 0, sg * 0.15);
    // le coude reste fixe contre le corps ; seule la main tourne autour de lui
    const grips = SIDES.map(([S, sg]) => rig.shoulder(S).add(v(sg * -0.04, -L.upperArm * 0.97 - r * Math.sin(a), 0.05 + r * Math.cos(a))));
    const h = mid(grips[0], grips[1]);
    s.handle.position.copy(h); Props.stretch(s.cable, h, PULLEY);
    SIDES.forEach(([S, sg], i) => rig.arm(S, grips[i], v(sg * 0.25, -0.2, -1)));
    return h;
  },
};
