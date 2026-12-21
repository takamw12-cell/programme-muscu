import { type PoseDef, v, lerp, SIDES, mid } from './types';

const H = 0.44, HZ = 0.2; // hauteur du banc, position du bassin
export const id = 'developpe-couche';
export const pose: PoseDef = {
  camera: { az: 42, swing: 18, height: 2.1, dist: 5.9, lookY: 0.5, lookZ: -0.1 },
  phases: [2.0, 0.3, 1.2, 0.8], effort: 'back',
  cues: ['<b>Descends</b> en 2 secondes', 'Touche la poitrine <b>sans rebond</b>', '<b>Pousse</b> la barre', 'Omoplates <b>serrées</b>'],
  pathOffset: v(0.62, 0, 0),
  setup: p => {
    p.bench(H, HZ - 0.5, 1.3, 0.3);
    for (const sg of [1, -1]) { p.post(sg * 0.62, HZ - 0.62, 1.0); p.box(0.05, 0.03, 0.1, sg * 0.62, 0.99, HZ - 0.58, 'frame'); }
    return { bar: p.barbell(0.2, 2.0) };
  },
  apply(t, rig, s) {
    const L = rig.len;
    // couché sur le dos, tête vers -Z, fesses sur le banc
    rig.setHips(v(0, H + 0.105, HZ), -Math.PI / 2); rig.bendSpine(-0.08); rig.head(0.1);
    for (const [S, sg] of SIDES) rig.leg(S, v(sg * 0.24, L.ankleY, HZ + 0.44), v(sg * 0.3, 1, 0.6), 0, sg * 0.18);   // pieds à plat, sous les genoux
    const sh = mid(rig.shoulder('L'), rig.shoulder('R'));
    // bras tendus au-dessus des épaules -> barre sur le milieu de la poitrine
    const bar = v(0, lerp(sh.y + 0.6, sh.y + 0.15, t), lerp(sh.z + 0.02, sh.z + 0.2, t));
    s.bar.position.copy(bar);
    for (const [S, sg] of SIDES) rig.arm(S, bar.clone().add(v(sg * 0.3, 0, 0)), v(sg * 0.8, -1, 0.75)); // coudes à 45°
    return bar;
  },
};
