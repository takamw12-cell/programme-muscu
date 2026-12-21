import { type PoseDef, v, lerp, rad, SIDES, mid } from './types';

export const id = 'releve-jambes';
const LIFT = 0.16;   // le corps pend : pieds à 16 cm du sol
export const pose: PoseDef = {
  camera: { az: 48, swing: 20, height: 1.4, dist: 5.4, lookY: 0.98 },
  phases: [1.2, 0.5, 2.0, 0.6], effort: 'out',
  cues: ['<b>Monte</b> les genoux', '<b>Enroule</b> le bassin', '<b>Redescends</b> en 2 secondes', 'Sans <b>élan</b>, dos au dossier'],
  pathOffset: v(0.45, 0, 0),
  setup(p, rig) {
    const L = rig.len, padY = L.shoulderY + LIFT - L.upperArm - 0.075;
    p.box(0.34, 0.6, 0.06, 0, L.hipY + LIFT + 0.36, -0.165);                      // dossier
    for (const sg of [-1, 1]) {
      p.box(0.11, 0.05, 0.34, sg * 0.25, padY, 0.12);                             // coussins des avant-bras
      p.box(0.05, 0.05, 0.6, sg * 0.25, padY - 0.05, -0.02, 'frame');
      p.post(sg * 0.25, -0.3, padY + 0.5); p.box(0.07, 0.05, 0.75, sg * 0.25, 0.025, -0.05, 'frame');
      const h = p.handle(0.14); h.rotation.z = 0; h.position.set(sg * 0.25, padY + 0.09, 0.3);
    }
    p.box(0.56, 0.06, 0.06, 0, padY + 0.47, -0.3, 'frame'); p.box(0.56, 0.06, 0.06, 0, 0.03, -0.3, 'frame');
    p.box(0.5, 0.04, 0.2, 0, 0.14, -0.2, 'frame');                               // marchepied
    return { padY };
  },
  apply(t, rig, s) {
    const L = rig.len, e = t * t * (3 - 2 * t), curl = 0.32 * e;
    // le bassin s'enroule ; les épaules ne bougent pas (le dos reste contre le dossier)
    rig.setHips(v(0, L.hipY + LIFT + 0.03 * e, 0.07 * e), -curl); rig.bendSpine(curl * 1.5); rig.head(-curl * 0.4);
    const th = rad(lerp(6, 112, e)), sh = rad(lerp(4, -18, e));
    const knees = SIDES.map(([S, sg]) => {
      const k = rig.hipJoint(S).add(v(sg * 0.02, -Math.cos(th), Math.sin(th)).multiplyScalar(L.thigh));
      rig.leg(S, k.clone().add(v(0, -Math.cos(sh), Math.sin(sh)).multiplyScalar(L.shin)), v(sg * 0.1, 0.3, 1), 0.45, sg * 0.1);
      return k;
    });
    for (const [S, sg] of SIDES) rig.arm(S, v(sg * 0.25, s.padY + 0.1, 0.3), v(sg * 0.5, -1, -0.5), 1, 'neutre');
    return mid(knees[0], knees[1]);
  },
};
