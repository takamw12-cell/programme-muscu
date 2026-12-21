import * as THREE from 'three';
import { type PoseDef, v, lerp, rad, SIDES } from './types';
import { Props } from '../props';

const H = 0.6, HZ = -0.3; // hauteur du siège, position du bassin
export const id = 'leg-curl';
export const pose: PoseDef = {
  camera: { az: 75, swing: 18, height: 1.0, dist: 4.9, lookY: 0.75, lookZ: 0.1 },
  phases: [1.2, 1.0, 2.0, 0.6], effort: 'out',
  cues: ['<b>Plie</b> les genoux', '<b>Serre</b> 1 seconde', '<b>Remonte</b> en 2 secondes', 'Fesses <b>sur le siège</b>'],
  pathOffset: v(0.42, 0, 0),
  setup: p => {
    p.box(0.44, 0.08, 0.5, 0, H - 0.04, HZ + 0.13);                       // siège
    const back = p.box(0.4, 0.78, 0.07, 0, H + 0.36, HZ - 0.23); back.rotation.x = -0.22; // dossier incliné
    p.box(0.3, H - 0.08, 0.2, 0, (H - 0.08) / 2, HZ - 0.08, 'frame'); p.box(0.7, 0.05, 0.9, 0, 0.025, HZ + 0.05, 'frame');
    p.box(0.5, 0.09, 0.14, 0, H + 0.215, HZ + 0.33);                      // coussin des cuisses
    const grips = SIDES.map(() => p.cable());
    const pad = p.add(new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.46, 24), new THREE.MeshStandardMaterial({ color: 0x0a0b0f, roughness: 0.6 })));
    pad.rotation.z = Math.PI / 2; pad.castShadow = true;
    return { pad, grips, rods: SIDES.map(() => p.cable()) };
  },
  apply(t, rig, s) {
    const L = rig.len, f = rad(lerp(8, 112, t)); // angle du tibia sous l'horizontale
    rig.setHips(v(0, H + 0.085 + L.hipDrop, HZ), -0.2); rig.bendSpine(0.04); rig.head(0.12);
    const dir = v(0, -Math.sin(f), Math.cos(f)), back = v(0, -Math.cos(f), -Math.sin(f));
    let pad = v(), knee = v();
    SIDES.forEach(([S, sg], i) => {
      knee = rig.hipJoint(S).add(v(sg * 0.02, 0.0, L.thigh));
      const ankle = knee.clone().addScaledVector(dir, L.shin);
      rig.leg(S, ankle, v(0, 1, 0.8), f - Math.PI / 2, 0);
      // coussin derrière le bas du tibia, juste au-dessus des talons
      if (S === 'L') pad = ankle.clone().addScaledVector(dir, -0.07).addScaledVector(back, 0.105).setX(0);
      const g = v(sg * 0.27, H + 0.1, HZ + 0.22);
      Props.stretch(s.grips[i], g.clone().add(v(0, -0.14, 0.05)), g.clone().add(v(0, 0.06, -0.02)));
      rig.arm(S, g, v(sg * 0.6, -0.3, -1), 1, 'neutre');
    });
    s.pad.position.copy(pad);
    SIDES.forEach(([, sg], i) => Props.stretch(s.rods[i], v(sg * 0.25, knee.y, knee.z), pad.clone().setX(sg * 0.25)));
    return pad;
  },
};
