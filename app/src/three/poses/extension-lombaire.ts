import { type PoseDef, v, lerp, rad, SIDES } from './types';

const A = Math.PI / 4;            // inclinaison du banc
export const id = 'extension-lombaire';
export const pose: PoseDef = {
  camera: { az: 80, swing: 16, height: 0.95, dist: 5.0, lookY: 0.75, lookZ: 0.15 },
  phases: [2.0, 0.4, 1.3, 0.9], effort: 'back',
  cues: ['<b>Descends</b> en 2 secondes', 'Dos <b>long</b>, menton rentré', '<b>Remonte</b> en serrant les fessiers', 'Corps <b>droit</b>, pas plus haut'],
  setup: p => {
    const pad = p.box(0.42, 0.1, 0.34); pad.rotation.x = -A;
    const roll = p.box(0.4, 0.1, 0.1);
    const plate = p.box(0.4, 0.03, 0.3, 0, 0, 0, 'frame'); plate.rotation.x = -A - Math.PI / 2;
    const beam = p.box(0.07, 0.07, 1.25, 0, 0, 0, 'frame'); beam.rotation.x = -A;
    p.box(0.6, 0.05, 1.3, 0, 0.025, 0.15, 'frame');
    return { pad, roll, plate, beam, post: p.post(0, 0.5, 0.8) };
  },
  apply(t, rig, s) {
    const L = rig.len, leg = (L.thigh + L.shin) * 0.997, d = v(0, Math.sin(A), Math.cos(A)), n = v(0, -Math.cos(A), Math.sin(A));
    const heel = v(0, 0.2, -0.5);
    const hips = heel.clone().addScaledVector(d, leg).add(v(0, L.hipDrop, 0));
    rig.setHips(hips, Math.PI / 2 - A + rad(lerp(0, 62, t))); rig.bendSpine(0.02);   // dos long : la charnière est à la hanche rig.head(lerp(-0.1, -0.3, t));
    for (const [S, sg] of SIDES) {
      const hj = rig.hipJoint(S);
      rig.leg(S, hj.clone().addScaledVector(d, -leg).setX(sg * 0.1), v(0, -1, 1), 0.75, 0);
      const sh = rig.shoulder(S), other = rig.shoulder(S === 'L' ? 'R' : 'L');
      rig.arm(S, other.clone().lerp(sh, 0.25).add(v(0, -0.06, 0).applyAxisAngle(v(1, 0, 0), 0)).addScaledVector(n, 0.11), v(sg * 0.6, -1, 0.2), 0.6);
    }
    // coussin sous le haut des cuisses, boudin derrière les talons, repose-pieds
    s.pad.position.copy(hips.clone().addScaledVector(d, -0.2).addScaledVector(n, 0.15));
    s.roll.position.copy(heel.clone().addScaledVector(d, 0.1).addScaledVector(n, -0.12));
    s.plate.position.copy(heel.clone().addScaledVector(d, -0.1).addScaledVector(n, 0.02));
    s.beam.position.copy(heel.clone().addScaledVector(d, leg * 0.5).addScaledVector(n, 0.24));
    return rig.shoulder('L').setX(0);
  },
};
