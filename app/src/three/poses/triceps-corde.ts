import * as THREE from 'three';
import { Props } from '../props';
import { type PoseDef, v, lerp, rad, SIDES, mid } from './types';

export const id = 'triceps-corde';
const ROPE = 0.27;   // longueur d'un brin de corde
const PULLEY = v(0, 1.85, 0.5);
const rope = (p: Props) => p.add(new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 10), new THREE.MeshStandardMaterial({ color: 0x0c0d11, roughness: 0.8 })));

export const pose: PoseDef = {
  camera: { az: 62, swing: 18, height: 1.35, dist: 5.9, lookY: 0.97, lookZ: 0.2 },
  phases: [1.2, 0.8, 2.0, 0.6], effort: 'out',
  cues: ['<b>Pousse</b> vers le bas', '<b>Écarte</b> les mains, serre', '<b>Remonte</b> en 2 secondes', 'Coudes <b>collés au corps</b>'],
  pathOffset: v(0.5, 0, 0),
  setup(p) {
    p.post(0, 0.72, 1.92); p.box(0.5, 0.05, 0.5, 0, 0.025, 0.72, 'frame');
    p.box(0.06, 0.06, 0.3, 0, 1.9, 0.6, 'frame'); p.box(0.3, 0.7, 0.12, 0, 0.4, 0.72, 'pad');
    return { cable: p.cable(), ropes: SIDES.map(() => rope(p)) };
  },
  apply(t, rig, s) {
    const L = rig.len, lean = rad(11), a = rad(lerp(110, 18, t)), open = Math.max(0, (t - 0.55) / 0.45);
    rig.setHips(v(0, L.hipY - 0.03, -0.12), lean); rig.bendSpine(0.04); rig.head(-0.12);
    for (const [S, sg] of SIDES) rig.leg(S, v(sg * 0.15, L.ankleY, 0), v(sg * 0.2, 0, 1), 0, sg * 0.2);
    const grips = SIDES.map(([S, sg]) => {
      // coude fixe contre les côtes ; seul l'avant-bras bouge
      const elbow = rig.shoulder(S).add(v(sg * 0.05, -L.upperArm * 0.95, 0.12));
      const grip = elbow.clone().add(v(sg * lerp(-0.33, 0.06, open), -Math.cos(a), Math.sin(a)).normalize().multiplyScalar(L.foreArm + 0.075));
      rig.arm(S, grip, v(sg * 0.25, -0.6, -1), 1, 'neutre');
      return grip;
    });
    // nœud de la corde au-dessus des mains, sur la ligne vers la poulie
    const m = mid(grips[0], grips[1]), knot = m.clone().add(v(0, Math.sqrt(ROPE * ROPE - grips[0].x ** 2), 0.02));
    Props.stretch(s.cable, PULLEY, knot);
    grips.forEach((g, i) => Props.stretch(s.ropes[i], knot, g.clone().addScaledVector(g.clone().sub(knot).normalize(), 0.07)));
    return m;
  },
};
