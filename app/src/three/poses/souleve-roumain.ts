import { type PoseDef, v, lerp, rad, SIDES, mid } from './types';

export const id = 'souleve-roumain';
export const pose: PoseDef = {
  camera: { az: 118, swing: 18, height: 1.2, dist: 5.6, lookY: 0.62 },
  phases: [2.0, 0.3, 1.3, 0.8], effort: 'back',
  cues: ['<b>Hanches en arrière</b>, en 2 secondes', 'Dos <b>plat</b>, barre aux tibias', '<b>Pousse les hanches</b> vers l\'avant', 'Souffle. <b>Barre contre les cuisses</b>'],
  pathOffset: v(1.02, 0, 0),
  setup: p => ({ bar: p.barbell(0.2) }),
  apply(t, rig, s) {
    const L = rig.len;
    // charnière de hanche : tibia presque vertical, la cuisse recule, le genou plie peu
    const a = rad(lerp(2, 7, t)), b = rad(lerp(2, 25, t)), c = rad(lerp(1, 64, t));
    const hz = L.shin * Math.sin(a) - L.thigh * Math.sin(b);
    const hy = L.ankleY + L.shin * Math.cos(a) + L.thigh * Math.cos(b) * 0.98 + L.hipDrop - 0.01;
    rig.setHips(v(0, hy, hz), c); rig.bendSpine(-0.04); rig.head(-c * 0.7);   // dos plat, poitrine sortie, nuque dans l'axe
    for (const [S, sg] of SIDES) rig.leg(S, v(sg * 0.13, L.ankleY, 0), v(sg * 0.1, 0, 1), 0, sg * 0.12);
    // la barre pend sous les épaules et reste contre les jambes
    const sh = mid(rig.shoulder('L'), rig.shoulder('R')), reach = (L.upperArm + L.foreArm + 0.075) * 0.97;
    const bz = lerp(0.115, 0.07, t);
    const bar = v(0, sh.y - Math.sqrt(Math.max(0.01, reach * reach - (sh.z - bz) ** 2)), bz);
    s.bar.position.copy(bar);
    for (const [S, sg] of SIDES) rig.arm(S, bar.clone().add(v(sg * 0.29, 0, 0)), v(sg * 0.6, 0, -1));
    return bar;
  },
};
