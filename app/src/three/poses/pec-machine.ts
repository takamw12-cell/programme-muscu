import * as THREE from 'three';
import { Props } from '../props';
import { type PoseDef, v, lerp, rad, SIDES } from './types';

export const id = 'pec-machine';
const TOP = 1.62;
const rod = (p: Props) => p.add(new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 1, 12), new THREE.MeshStandardMaterial({ color: 0x11183a, roughness: 0.45, metalness: 0.6 })));
export const pose: PoseDef = {
  camera: { az: 28, swing: 22, height: 1.5, dist: 5.1, lookY: 0.74, lookZ: 0.1 },
  phases: [1.2, 1.0, 2.0, 0.6], effort: 'out',
  cues: ['<b>Rapproche</b> les poignées', '<b>Serre</b> 1 seconde', '<b>Reviens</b> en 2 secondes', 'Dos <b>collé au dossier</b>'],
  pathOffset: v(0.12, 0.45, 0),
  setup(p) {
    p.box(0.4, 0.07, 0.42, 0, 0.455, 0.08); p.box(0.1, 0.42, 0.1, 0, 0.21, 0.08, 'frame');   // siège
    p.box(0.34, 0.75, 0.07, 0, 0.9, -0.2);                                                    // dossier
    p.box(0.1, TOP, 0.1, 0, TOP / 2, -0.29, 'frame'); p.box(0.6, 0.06, 0.4, 0, 0.03, -0.2, 'frame');
    p.box(0.62, 0.07, 0.07, 0, TOP, -0.06, 'frame'); p.box(0.07, 0.07, 0.3, 0, TOP, -0.17, 'frame');
    const h = SIDES.map(() => { const o = p.handle(0.24); o.rotation.z = 0; return o; });
    return { h, arms: SIDES.map(() => [rod(p), rod(p)]) };
  },
  apply(t, rig, s) {
    const L = rig.len, phi = rad(lerp(82, -11, t)), R = L.upperArm + L.foreArm + 0.035;
    rig.setHips(v(0, L.ankleY + L.shin + L.hipDrop - 0.01, -0.04), -0.03); rig.bendSpine(-0.04); rig.head(0.03);
    for (const [S, sg] of SIDES) rig.leg(S, v(sg * 0.2, L.ankleY, L.thigh - 0.02), v(sg * 0.3, 1, 0.3), 0, sg * 0.2);
    let track = v();
    SIDES.forEach(([S, sg], i) => {
      // le bras, un peu plié, tourne autour de l'épaule dans un plan horizontal
      const sh = rig.shoulder(S), grip = sh.clone().add(v(sg * Math.sin(phi) * R, -0.04, Math.cos(phi) * R));
      rig.arm(S, grip, v(sg * Math.cos(phi), -0.25, -Math.sin(phi)), 1, v(0, -1, 0));
      s.h[i].position.copy(grip);
      const pivot = v(sg * 0.28, TOP, -0.06), top = v(grip.x, TOP, grip.z);
      Props.stretch(s.arms[i][0], pivot, top); Props.stretch(s.arms[i][1], top, grip.clone().add(v(0, 0.12, 0)));
      if (sg > 0) track = grip;
    });
    return track;
  },
};
