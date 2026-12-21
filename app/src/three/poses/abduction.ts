import { type PoseDef, v, lerp, rad, SIDES } from './types';

const H = 0.6, HZ = -0.3;
export const id = 'abduction';
export const pose: PoseDef = {
  camera: { az: 18, swing: 16, height: 1.0, dist: 4.9, lookY: 0.75, lookZ: 0.1 },
  phases: [1.2, 1.0, 2.0, 0.6], effort: 'out',
  cues: ['<b>Écarte</b> les genoux', '<b>Serre</b> 1 seconde', '<b>Reviens</b> en 2 secondes', 'Dos <b>contre le dossier</b>'],
  setup: p => {
    p.box(0.44, 0.08, 0.5, 0, H - 0.04, HZ + 0.13);
    const back = p.box(0.4, 0.78, 0.07, 0, H + 0.36, HZ - 0.23); back.rotation.x = -0.22;
    p.box(0.3, H - 0.08, 0.2, 0, (H - 0.08) / 2, HZ - 0.08, 'frame'); p.box(0.7, 0.05, 0.9, 0, 0.025, HZ + 0.05, 'frame');
    return { pads: SIDES.map(() => p.box(0.05, 0.2, 0.16)), arms: SIDES.map(() => p.cable()), grips: SIDES.map(() => p.cable()) };
  },
  apply(t, rig, s) {
    const L = rig.len, a = rad(lerp(6, 36, t)); // ouverture de chaque cuisse
    rig.setHips(v(0, H + 0.085 + L.hipDrop, HZ), -0.2); rig.bendSpine(0.04); rig.head(0.1);
    let out = v();
    SIDES.forEach(([S, sg], i) => {
      const hip = rig.hipJoint(S);
      const knee = hip.clone().add(v(sg * Math.sin(a) * L.thigh, 0, Math.cos(a) * L.thigh));
      const ankle = knee.clone().add(v(sg * 0.02, -L.shin, 0.06));
      rig.leg(S, ankle, v(sg * Math.sin(a), 0.6, Math.cos(a)), 0, sg * a);
      const pad = knee.clone().add(v(sg * 0.095, -0.02, -0.04));
      s.pads[i].position.copy(pad); s.pads[i].rotation.y = sg * a;
      s.arms[i].position.set(0, 0, 0);
      const base = v(sg * 0.12, 0.12, HZ + 0.1);
      stretch(s.arms[i], base, pad);
      const g = v(sg * 0.27, H + 0.1, HZ + 0.22);
      stretch(s.grips[i], g.clone().add(v(0, -0.14, 0.05)), g.clone().add(v(0, 0.06, -0.02)));
      rig.arm(S, g, v(sg * 0.6, -0.3, -1), 1, 'neutre');
      if (S === 'L') out = pad;
    });
    return out;
  },
};
import { Props } from '../props';
const stretch = Props.stretch;
