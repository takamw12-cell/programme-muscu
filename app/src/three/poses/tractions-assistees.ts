import * as THREE from 'three';
import { Props } from '../props';
import { type PoseDef, v, lerp, SIDES, mid } from './types';

export const id = 'tractions-assistees';
const BAR = 1.8, GRIP_X = 0.36;
const rod = (p: Props) => p.add(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1, 12), new THREE.MeshStandardMaterial({ color: 0x11183a, roughness: 0.45, metalness: 0.6 })));

export const pose: PoseDef = {
  camera: { az: 148, swing: 20, height: 1.5, dist: 5.9, lookY: 0.96 },
  phases: [1.3, 0.5, 2.0, 0.6], effort: 'out',
  cues: ['<b>Tire</b> : menton au-dessus de la barre', '<b>Sors</b> la poitrine', '<b>Redescends</b> en 2 secondes', 'Épaules <b>loin des oreilles</b>'],
  pathOffset: v(0.75, 0, 0),
  setup(p) {
    for (const sg of [-1, 1]) p.post(sg * 0.62, 0.12, BAR + 0.04);
    const bar = p.handle(1.3); bar.position.set(0, BAR, 0.12);
    p.box(1.34, 0.05, 0.6, 0, 0.025, 0, 'frame');
    return { pad: p.box(0.46, 0.07, 0.26, 0, 0, 0), piston: rod(p) };
  },
  apply(t, rig, s) {
    const L = rig.len, e = t * t * (3 - 2 * t);
    // bas : bras presque tendus ; haut : le menton passe la barre
    const hy = BAR - lerp(0.585, 0.135, e) - (L.shoulderY - L.hipY), lean = lerp(-0.04, -0.16, e);
    rig.setHips(v(0, hy, lerp(0.02, 0.0, e)), lean); rig.bendSpine(lerp(0, -0.12, e)); rig.head(lerp(-0.1, -0.2, e));
    // genoux sur le coussin, tibias vers l'arrière
    const knees = SIDES.map(([S, sg]) => {
      const k = rig.hipJoint(S).add(v(sg * 0.03, -L.thigh * 0.985, 0.075));
      rig.leg(S, k.clone().add(v(0, 0.1, -L.shin * 0.97)), v(sg * 0.1, -0.3, 1), 2.8, 0);
      return k;
    });
    const k = mid(knees[0], knees[1]);
    s.pad.position.set(0, k.y - 0.095, k.z - 0.07);
    Props.stretch(s.piston, v(0, 0.04, k.z - 0.07), v(0, k.y - 0.13, k.z - 0.07));
    for (const [S, sg] of SIDES) rig.arm(S, v(sg * GRIP_X, BAR, 0.12), v(sg * 1, -0.6, lerp(0.1, -0.5, e)));
    return mid(rig.shoulder('L'), rig.shoulder('R'));
  },
};
