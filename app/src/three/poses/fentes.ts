import * as THREE from 'three';
import { type PoseDef, v, lerp, SIDES } from './types';

const sm = THREE.MathUtils.smoothstep;
const Z0 = -0.42, STEP = 0.8;        // départ en arrière du tapis, longueur du pas

export const id = 'fentes';
export const pose: PoseDef = {
  camera: { az: 62, swing: 18, height: 1.3, dist: 5.0, lookY: 0.85 },
  phases: [1.8, 0.3, 1.4, 0.7], effort: 'back',
  cues: ['Grand <b>pas en avant</b>, descends', 'Genou arrière <b>près du sol</b>', '<b>Pousse</b> sur le pied avant', 'Buste <b>droit</b>. Change de jambe'],
  pathOffset: v(0.55, 0, 0),
  setup: p => ({ L: p.dumbbell(), R: p.dumbbell() }),
  apply(t, rig, s) {
    const L = rig.len;
    const step = sm(t, 0, 0.5), down = sm(t, 0.25, 1), heel = sm(t, 0.1, 0.7);
    const hips = v(0, lerp(L.hipY - 0.012, L.ankleY + L.thigh + L.hipDrop + 0.03, down), Z0 + lerp(0, STEP * 0.52, sm(t, 0, 0.75)));
    rig.setHips(hips, 0.06 * down); rig.bendSpine(0.04 * down); rig.head(0);
    // jambe gauche : fait le pas. Jambe droite : reste en place, le talon se lève
    rig.leg('L', v(0.11, L.ankleY + 0.09 * Math.sin(Math.PI * step), Z0 + STEP * step), v(0.05, 0, 1), 0.25 * Math.sin(Math.PI * step));
    const hp = 1.05 * heel;
    rig.leg('R', v(-0.11, L.ankleY + 0.13 * Math.sin(hp) - 0.03 * (1 - Math.cos(hp)), Z0 + 0.13 * (1 - Math.cos(hp))), v(-0.05, -0.2, 1), hp);
    let out = v();
    for (const [S, sg] of SIDES) {
      const g = rig.shoulder(S).add(v(sg * 0.17, -(L.upperArm + L.foreArm + 0.075) * 0.95, 0.03));   // haltères écartés des cuisses
      rig.arm(S, g, v(sg * 0.3, 0, -1), 1, 'neutre');
      s[S].position.copy(g); s[S].rotation.y = Math.PI / 2;
      if (S === 'L') out = g;
    }
    return out;
  },
};
