import * as THREE from 'three';
import { type PoseDef, v, lerp, rad, SIDES } from './types';

const STEP_H = 0.16, BALL_Z = 0.06;   // marche ; ligne d'appui de l'avant du pied

export const id = 'mollets';
export const pose: PoseDef = {
  camera: { az: 128, swing: 18, height: 0.9, dist: 5.9, lookY: 0.82 },
  phases: [1.0, 1.0, 2.0, 0.5], effort: 'out',
  cues: ['<b>Monte</b> sur la pointe des pieds', '<b>Tiens</b> 1 seconde en haut', '<b>Descends</b> les talons en 2 secondes', 'Genoux <b>tendus</b>'],
  pathOffset: v(0.35, 0, 0),
  setup: (p, rig) => {
    p.box(0.9, STEP_H, 0.4, 0, STEP_H / 2, BALL_Z + 0.16, 'frame');
    p.box(0.9, 0.012, 0.03, 0, STEP_H, BALL_Z - 0.03, 'accent');   // arête de la marche
    const toes: Record<string, THREE.Object3D | undefined> = {};
    rig.root.traverse(o => { const m = /(Left|Right)ToeBase$/.exec(o.name); if (m) toes[m[1][0]] = o; });
    return { toes };
  },
  apply(t, rig, s) {
    const L = rig.len, a = rad(lerp(-20, 34, t));
    // la cheville tourne autour de l'appui de l'avant du pied
    const up = L.ankleY - 0.02, back = 0.115;
    const ankle = v(0, STEP_H + 0.02 + up * Math.cos(a) + back * Math.sin(a), BALL_Z + up * Math.sin(a) - back * Math.cos(a));
    rig.setHips(v(0, ankle.y + L.hipY - L.ankleY - 0.006, ankle.z + 0.035), 0.03); rig.bendSpine(0); rig.head(0);
    for (const [S, sg] of SIDES) {
      rig.leg(S, v(sg * 0.12, ankle.y, ankle.z), v(0, 0, 1), a);
      // les orteils restent à plat sur la marche (le rig ne les plie pas)
      const toe = s.toes[S] as THREE.Object3D | undefined;
      if (toe) {
        const q = new THREE.Quaternion().setFromAxisAngle(v(1, 0, 0), -a).multiply(toe.getWorldQuaternion(new THREE.Quaternion()));
        toe.quaternion.copy(toe.parent!.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(q)); toe.updateWorldMatrix(false, true);
      }
      rig.arm(S, rig.shoulder(S).add(v(sg * 0.08, -(L.upperArm + L.foreArm + 0.075) * 0.98, 0.04)), v(sg * 0.3, 0, -1), 0.4);
    }
    return v(0.12, ankle.y - 0.05, ankle.z - 0.06);
  },
};
