import * as THREE from 'three';
import { Props } from '../props';
import { type PoseDef, v, lerp, rad, SIDES, mid } from './types';

export const id = 'presse';
const TILT = rad(45), D = v(0, Math.sin(TILT), Math.cos(TILT));   // direction du rail
const BACK = rad(-52);                                              // dossier incliné vers l'arrière
const rod = (p: Props) => p.add(new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1, 12), new THREE.MeshStandardMaterial({ color: 0x11183a, roughness: 0.45, metalness: 0.6 })));

export const pose: PoseDef = {
  camera: { az: 76, swing: 18, height: 1.2, dist: 5.7, lookY: 0.62, lookZ: -0.12 },
  phases: [2.0, 0.35, 1.3, 0.75], effort: 'back',
  cues: ['<b>Descends</b> le plateau en 2 secondes', 'Genoux à <b>angle droit</b>', '<b>Pousse</b> sans verrouiller', 'Fesses <b>collées au siège</b>'],
  pathOffset: v(0.5, 0, 0),
  setup(p) {
    const hips = v(0, 0.36, -0.52), up = v(0, Math.cos(BACK), Math.sin(BACK));
    const back = p.box(0.4, 0.08, 0.78, 0, 0, 0); back.position.copy(hips).addScaledVector(up, 0.3).add(v(0, -0.09, -0.1)); back.rotation.x = BACK + Math.PI / 2;
    p.box(0.4, 0.08, 0.34, 0, 0.2, -0.42); p.box(0.5, 0.16, 0.9, 0, 0.08, -0.6, 'frame');
    for (const sg of [-1, 1]) {
      Props.stretch(rod(p), v(sg * 0.4, 0.03, -0.2), v(sg * 0.4, 0.03, -0.2).addScaledVector(D, 1.45));
      p.box(0.04, 0.04, 0.16, sg * 0.3, 0.3, -0.4, 'accent');
    }
    const plate = p.box(0.72, 0.5, 0.05, 0, 0, 0, 'frame'); plate.rotation.x = -TILT;
    return { hips, plate, carriage: p.box(0.9, 0.09, 0.09, 0, 0, 0, 'frame'), strut: rod(p) };
  },
  apply(t, rig, s) {
    const L = rig.len;
    rig.setHips(s.hips, BACK); rig.bendSpine(0.1); rig.head(0.35);
    // les chevilles glissent le long du rail : jambes presque tendues -> genoux à 90°
    const reach = lerp((L.thigh + L.shin) * 0.975, Math.hypot(L.thigh, L.shin), t);
    const ankles = SIDES.map(([S, sg]) => {
      const a = rig.hipJoint(S).add(v(sg * 0.1, 0.05, 0)).addScaledVector(D, reach);
      rig.leg(S, a, v(sg * 0.35, 1, -0.2), -TILT - Math.PI / 2, 0);
      return a;
    });
    const c = mid(ankles[0], ankles[1]).addScaledVector(D, L.ankleY + 0.03).add(v(0, 0.06, -0.06));
    s.plate.position.copy(c);
    const car = v(0, 0.03, -0.2).addScaledVector(D, c.clone().sub(v(0, 0.03, -0.2)).dot(D) + 0.1);
    s.carriage.position.copy(car); Props.stretch(s.strut, car, c.clone().addScaledVector(D, 0.03));
    for (const [S, sg] of SIDES) rig.arm(S, v(sg * 0.3, 0.3, -0.4), v(sg * 1, 0, -0.6), 1, 'neutre');
    return c;
  },
};
