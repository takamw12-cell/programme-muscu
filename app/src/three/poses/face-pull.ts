import * as THREE from 'three';
import { Props } from '../props';
import { type PoseDef, v, lerp, SIDES, mid } from './types';

export const id = 'face-pull';
const ROPE = 0.28;   // longueur d'un brin de corde
const PULLEY = v(0, 1.6, 0.98);
const rope = (p: Props) => p.add(new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1, 10), new THREE.MeshStandardMaterial({ color: 0x0c0d11, roughness: 0.8 })));

export const pose: PoseDef = {
  camera: { az: 138, swing: 20, height: 1.6, dist: 5.6, lookY: 0.84, lookZ: 0.2 },
  phases: [1.2, 0.7, 2.0, 0.6], effort: 'out',
  cues: ['<b>Tire</b> vers le visage', '<b>Écarte</b> les mains, coudes hauts', '<b>Reviens</b> en 2 secondes', 'Buste <b>immobile</b>'],
  pathOffset: v(0, 0.35, 0),
  setup(p) {
    p.post(0, 1.05, 2.0); p.box(0.5, 0.05, 0.5, 0, 0.025, 1.05, 'frame');
    p.box(0.08, 0.1, 0.1, 0, 1.6, 1.02, 'accent'); p.box(0.3, 0.7, 0.12, 0, 0.4, 1.05, 'pad');
    return { cable: p.cable(), ropes: SIDES.map(() => rope(p)) };
  },
  apply(t, rig, s) {
    const L = rig.len, e = t * t * (3 - 2 * t);
    // un pied devant, buste droit, très léger appui arrière
    rig.setHips(v(0, L.hipY - 0.035, -0.42), -0.04); rig.bendSpine(-0.03); rig.head(0.03);
    rig.leg('L', v(0.14, L.ankleY, -0.22), v(0.2, 0, 1), 0, 0.15);
    rig.leg('R', v(-0.14, L.ankleY, -0.56), v(-0.2, 0, 1), 0, -0.2);
    const head = rig.pos('Head');
    const grips = SIDES.map(([S, sg]) => {
      const sh = rig.shoulder(S);
      const far = v(sg * 0.05, 1.56, sh.z + L.upperArm + L.foreArm + 0.05);
      const near = v(sg * 0.26, head.y + 0.1, head.z + 0.2);   // la corde arrive au front, mains devant la tête
      const grip = far.lerp(near, e);
      // coudes hauts : ils restent au-dessus des épaules et partent sur les côtés
      rig.arm(S, grip, v(sg * 1, lerp(0.1, 0.45, e), lerp(0, -0.5, e)), 1, 'neutre');
      return grip;
    });
    const m = mid(grips[0], grips[1]), knot = m.clone().add(v(0, -0.01, Math.sqrt(ROPE * ROPE - grips[0].x ** 2)));
    Props.stretch(s.cable, PULLEY, knot);
    grips.forEach((g, i) => Props.stretch(s.ropes[i], knot, g.clone().addScaledVector(g.clone().sub(knot).normalize(), 0.07)));
    return m;
  },
};
