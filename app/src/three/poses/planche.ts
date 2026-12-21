import { type PoseDef, v, SIDES } from './types';

export const id = 'planche';
export const pose: PoseDef = {
  camera: { az: 62, swing: 16, height: 0.75, dist: 4.7, lookY: 0.3, lookZ: 0.0 },
  // tenue statique : t n'est qu'une respiration lente
  phases: [2.5, 0.2, 2.5, 0.2], effort: 'out',
  cues: ['<b>Tiens</b>. Inspire par le nez', 'Ventre et fessiers <b>serrés</b>', '<b>Tiens</b>. Souffle lentement', 'Une <b>ligne droite</b> tête-talons'],
  setup: () => ({}),
  apply(t, rig) {
    const L = rig.len, a = 0.14; // inclinaison du corps : épaules plus hautes que les talons
    const pitch = Math.PI / 2 - a, hz = 0.12;
    // 1er passage pour lire la hauteur des épaules, 2e pour poser les coudes au sol
    rig.setHips(v(0, 0.3, hz), pitch);
    const dy = L.upperArm + 0.045 - rig.shoulder('L').y + 0.006 * t;
    rig.setHips(v(0, 0.3 + dy, hz), pitch); rig.bendSpine(0.03 + 0.03 * t); rig.head(-0.25);
    for (const [S, sg] of SIDES) {
      const leg = (L.thigh + L.shin) * 0.997;
      const ankle = rig.hipJoint(S).add(v(sg * 0.01, -Math.sin(a) * leg, -Math.cos(a) * leg));
      rig.leg(S, ankle, v(0, -1, 0), 1.25, 0); // sur la pointe des pieds
      const sh = rig.shoulder(S);
      rig.arm(S, v(sh.x + sg * 0.0, 0.035, sh.z + L.foreArm + 0.07), v(0, -1, -0.4), 0.5); // avant-bras à plat
    }
    return null;
  },
};
