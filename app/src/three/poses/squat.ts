import * as THREE from 'three';
import { type PoseDef, v, lerp, rad, SIDES, mid } from './types';
import { playClip, clipTime, type Clip } from '../mocap';
import clip from '../clips/squat.json';
const CLIP = clip as Clip, IK = !new URLSearchParams(globalThis.location?.search ?? '').has('mc');

export const id = 'squat';
export const pose: PoseDef = {
  camera: { az: 42, swing: 22, height: 1.4, dist: 4.9, lookY: 0.9 },
  phases: [2.0, 0.35, 1.3, 0.75], effort: 'back',
  cues: ['<b>Descends</b> en 2 secondes', 'Cuisses <b>parallèles</b>', '<b>Pousse</b> dans le sol', 'Souffle. <b>Serre le ventre</b>'],
  pathOffset: v(1.02, 0, 0),
  setup: p => ({ bar: p.barbell() }),
  linear: !IK,
  apply(t, rig, s, ph) {
    if (!IK) {   // mouvement d'une vraie personne : le corps vient du clip, la barre reste posée sur les épaules
      playClip(CLIP, clipTime(CLIP, t, ph ?? 0), rig, { anchor: 'pieds', closed: 0 });
      const sh = mid(rig.shoulder('L'), rig.shoulder('R')), nk = rig.pos('Neck'), up = nk.clone().sub(rig.pos('Hips')).normalize(), back = v(0, 0, -1).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(v(0, 1, 0), up));
      const bar = sh.clone().addScaledVector(up, -0.03).addScaledVector(back, 0.11);
      s.bar.position.copy(bar);
      for (const [S, sg] of SIDES) rig.arm(S, bar.clone().add(v(sg * 0.5, 0, 0.012)), v(sg * 0.7, -1, -0.2));
      return bar;
    }
    const L = rig.len, a = rad(lerp(7, 28, t)), b = rad(lerp(9, 99, t));
    const hz = L.shin * Math.sin(a) - L.thigh * Math.sin(b);
    const hy = L.ankleY + L.shin * Math.cos(a) + L.thigh * Math.cos(b) * 0.98 + L.hipDrop - 0.01;
    const c = Math.asin(Math.max(-0.9, Math.min(0.9, (0.06 - hz) / L.torso)));
    rig.setHips(v(0, hy, hz), c * 0.8); rig.bendSpine(c * 0.2); rig.head(-c * 0.7);
    for (const [S, sg] of SIDES) rig.leg(S, v(sg * 0.21, L.ankleY, 0), v(sg * 0.45, 0, 1), 0, sg * 0.3);
    const up = v(0, 1, 0).applyAxisAngle(v(1, 0, 0), c), back = v(0, 0, -1).applyAxisAngle(v(1, 0, 0), c);
    const bar = mid(rig.shoulder('L'), rig.shoulder('R')).addScaledVector(up, -0.055).addScaledVector(back, 0.115);
    s.bar.position.copy(bar);
    for (const [S, sg] of SIDES) rig.arm(S, bar.clone().add(v(sg * 0.5, 0, 0.012)), v(sg * 0.7, -1, -0.2));   // coudes sous la barre
    return bar;
  },
};
