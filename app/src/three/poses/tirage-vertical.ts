import { type PoseDef, v, lerp, SIDES, mid } from './types';
import { Props } from '../props';

const H = 0.46, PULLEY = v(0, 2.02, 0.16); // hauteur du siège, poulie haute
export const id = 'tirage-vertical';
export const pose: PoseDef = {
  camera: { az: 150, swing: 18, height: 1.5, dist: 5.9, lookY: 1.05 },
  phases: [1.2, 0.4, 2.0, 0.7], effort: 'out',
  cues: ['<b>Tire</b> vers le haut de la poitrine', '<b>Serre</b> les omoplates', '<b>Remonte</b> en 2 secondes', 'Épaules <b>basses</b>'],
  pathOffset: v(-0.62, 0, 0),
  setup: p => {
    p.bench(H, -0.02, 0.4, 0.34);
    // tour de la machine devant le pratiquant, bras de poulie, coussin des cuisses
    p.post(0, 0.86, 2.1); p.box(0.06, 0.06, 0.78, 0, 2.08, 0.5, 'frame'); p.box(0.3, 0.9, 0.12, 0, 0.45, 0.95, 'frame');
    p.box(0.05, 0.05, 0.5, 0, H + 0.235, 0.62, 'frame'); p.box(0.5, 0.1, 0.13, 0, H + 0.235, 0.33);
    return { bar: p.handle(1.15), cable: p.cable() };
  },
  apply(t, rig, s) {
    const L = rig.len, lean = lerp(-0.06, -0.2, t); // buste à peine en arrière
    rig.setHips(v(0, H + 0.085 + L.hipDrop, -0.02), lean); rig.bendSpine(lerp(0, -0.1, t)); rig.head(lerp(-0.2, 0.05, t));
    for (const [S, sg] of SIDES) rig.leg(S, v(sg * 0.17, L.ankleY, L.thigh + 0.0), v(sg * 0.2, 1, 0.6), 0, sg * 0.1);
    const sh = mid(rig.shoulder('L'), rig.shoulder('R'));
    // bras presque tendus vers la poulie -> barre sur le haut de la poitrine
    const bar = v(0, lerp(sh.y + 0.56, sh.y - 0.075, t), lerp(PULLEY.z, sh.z + 0.185, t));
    s.bar.position.copy(bar); Props.stretch(s.cable, bar, PULLEY);
    for (const [S, sg] of SIDES) rig.arm(S, bar.clone().add(v(sg * 0.4, 0, 0)), v(sg * 0.7, -1, -0.25));
    return bar;
  },
};
