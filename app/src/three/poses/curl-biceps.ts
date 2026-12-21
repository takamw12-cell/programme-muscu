import { type PoseDef, v, lerp, rad, SIDES } from './types';
import { playClip, clipTime, type Clip } from '../mocap';
import clip from '../clips/curl-biceps.json';
const CLIP = clip as Clip, IK = new URLSearchParams(globalThis.location?.search ?? '').has('ik');

export const id = 'curl-biceps';
export const pose: PoseDef = {
  camera: { az: 38, swing: 20, height: 1.35, dist: 4.9, lookY: 0.92 },
  phases: [1.2, 0.4, 2.0, 0.7], effort: 'out',
  cues: ['<b>Monte</b> vers les épaules', '<b>Serre</b> les biceps', '<b>Redescends</b> en 2 secondes', 'Coudes <b>collés</b> au corps'],
  pathOffset: v(0.22, 0, 0),
  setup: p => ({ db: SIDES.map(() => p.dumbbell()) }),
  linear: !IK,
  apply(t, rig, s, ph) {
    if (!IK) {   // mouvement d'une vraie personne
      const g = playClip(CLIP, clipTime(CLIP, t, ph ?? 0), rig, { anchor: 'pieds', legs: false, hold: 'sup' });
      s.db[0].position.copy(g.L); s.db[1].position.copy(g.R);
      return g.L;
    }
    const L = rig.len, th = rad(lerp(12, 138, t));
    rig.setHips(v(0, L.hipY - 0.004, 0), 0); rig.bendSpine(-0.02); rig.head(0.05);
    let mark = v();
    SIDES.forEach(([S, sg], i) => {
      rig.leg(S, v(sg * 0.13, L.ankleY, 0), v(sg * 0.2, 0, 1), 0, sg * 0.2);
      // le coude reste fixe contre le corps ; l'avant-bras tourne autour de lui
      const elbow = rig.shoulder(S).add(v(sg * 0.07, -L.upperArm * 0.97, -0.02));
      const grip = elbow.add(v(sg * lerp(0.05, 0.0, t), -Math.cos(th), Math.sin(th)).multiplyScalar(L.foreArm + 0.075));
      rig.arm(S, grip, v(sg * 0.15, -1, -0.6), 1, 'sup');
      s.db[i].position.copy(grip);
      if (S === 'L') mark = grip;
    });
    return mark;
  },
};
