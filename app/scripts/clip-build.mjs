// Fabrique un clip de mouvement à partir d'une capture brute (scripts/mocap.mjs).
//   node scripts/clip-build.mjs <brut.json> <id> [options]
// options (clé=valeur) : signal=hipY|wristY|… (ce qui marque une répétition), sym=1 (moyenne gauche/droite), from=, to= (images à garder)
// Sortie : src/three/clips/<id>.json — directions des os dans le repère du corps, une répétition, bouclable.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
const [rawPath, id, ...args] = process.argv.slice(2), opt = Object.fromEntries(args.map(a => a.split("=")));
const raw = JSON.parse(readFileSync(rawPath, 'utf8'));
const I = { nose: 0, earL: 7, earR: 8, shL: 11, shR: 12, elL: 13, elR: 14, wrL: 15, wrR: 16, hipL: 23, hipR: 24, knL: 25, knR: 26, anL: 27, anR: 28, heL: 29, heR: 30, toL: 31, toR: 32 };
const V = { sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]], mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
  dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2], cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
  len: a => Math.hypot(a[0], a[1], a[2]), norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }, mid: (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2] };

// 1. repère : MediaPipe donne x à droite de l'image, y vers le bas, z vers le fond -> y vers le haut, z vers la caméra
let F = raw.frames.map(f => f && f.w.map(p => [p[0], -p[1], -p[2], p[3]]));
// images manquantes : on reprend la précédente
for (let i = 0; i < F.length; i++) if (!F[i]) F[i] = F[i - 1] ?? F.find(Boolean);
if (opt.from || opt.to) F = F.slice(+(opt.from ?? 0), +(opt.to ?? F.length));
// 2. lissage dans le temps (moyenne glissante pondérée, 2 passes) : retire le tremblement de la détection
const smooth = (A, r) => A.map((_, i) => A[0].map((__, j) => { let s = [0, 0, 0], w = 0; for (let k = -r; k <= r; k++) { const f = A[Math.min(A.length - 1, Math.max(0, i + k))], g = r + 1 - Math.abs(k); s = V.add(s, V.mul(f[j], g)); w += g; } return [...V.mul(s, 1 / w), A[i][j][3]]; }));
F = smooth(smooth(F, +(opt.smooth ?? 4)), 2);
// 3. le corps regarde vers +z : on tourne autour de la verticale d'après la ligne des hanches et des épaules (moyenne du clip)
let rx = [0, 0, 0];
for (const f of F) rx = V.add(rx, V.add(V.sub(f[I.hipL], f[I.hipR]), V.sub(f[I.shL], f[I.shR])));
const yaw = Math.atan2(-rx[2], rx[0]);   // angle de la ligne droite->gauche par rapport à +x
const rot = p => { const c = Math.cos(yaw), s = Math.sin(yaw); return [p[0] * c - p[2] * s, p[1], p[0] * s + p[2] * c, p[3]]; };
F = F.map(f => f.map(p => rot(p)));
// la gauche du corps doit être en +x et l'avant en +z : sinon demi-tour
{ const f = F[0], right = V.sub(f[I.hipL], f[I.hipR]), fwd = V.sub(V.mid(f[I.toL], f[I.toR]), V.mid(f[I.heL], f[I.heR])); if (right[0] < 0) F = F.map(g => g.map(p => [-p[0], p[1], -p[2], p[3]])); const f2 = F[0], fw2 = V.sub(V.mid(f2[I.toL], f2[I.toR]), V.mid(f2[I.heL], f2[I.heR])); console.log('avant (doit être z > 0) :', fw2.map(x => +x.toFixed(2)), '| pieds vus :', (f[I.toL][3] ?? 0).toFixed(2)); }

{ const vis = i => F.reduce((t, f) => t + f[i][3], 0) / F.length; console.log('visibilité coude G/D :', vis(I.elL).toFixed(2), vis(I.elR).toFixed(2), '| genou G/D :', vis(I.knL).toFixed(2), vis(I.knR).toFixed(2), '| cheville G/D :', vis(I.anL).toFixed(2), vis(I.anR).toFixed(2)); }
// 4. une répétition : entre deux extrêmes du signal
const sig = { hipY: f => -Math.min(f[I.anL][1], f[I.anR][1]), wristY: f => (f[I.wrL][1] + f[I.wrR][1]) / 2 - (f[I.shL][1] + f[I.shR][1]) / 2,
  wristZ: f => (f[I.wrL][2] + f[I.wrR][2]) / 2, kneeY: f => (f[I.knL][1] + f[I.knR][1]) / 2, elbowY: f => (f[I.elL][1] + f[I.elR][1]) / 2 - (f[I.shL][1] + f[I.shR][1]) / 2, ankleY: f => (f[I.anL][1] + f[I.anR][1]) / 2 }[opt.signal ?? 'hipY'];
const S = F.map(sig), lo = Math.min(...S), hi = Math.max(...S), midv = (lo + hi) / 2;
// repos = côté du signal où le clip commence ; on coupe de repos à repos en passant une fois par l'autre extrême
const startHigh = opt.rest ? opt.rest === 'high' : S[0] > midv;
 const rest = i => (startHigh ? S[i] > midv + (hi - lo) * 0.3 : S[i] < midv - (hi - lo) * 0.3), far = i => (startHigh ? S[i] < midv - (hi - lo) * 0.25 : S[i] > midv + (hi - lo) * 0.25);
let a = 0; while (a < S.length && !rest(a)) a++;
let b = a; while (b < S.length && !far(b)) b++;          // atteint l'autre extrême
let c = b; while (c < S.length && !rest(c)) c++;          // revient au repos
// affiner : départ = dernier extrême de repos avant b, fin = premier extrême de repos après b
const ext = (i0, i1) => { let k = i0; for (let i = i0; i <= i1 && i < S.length; i++) if (startHigh ? S[i] > S[k] : S[i] < S[k]) k = i; return k; };
const start = ext(Math.max(0, a), Math.max(a, b - 1)), end = ext(Math.min(S.length - 1, c), Math.min(S.length - 1, c + 12));
const peak = (() => { let k = start; for (let i = start; i <= end; i++) if (startHigh ? S[i] < S[k] : S[i] > S[k]) k = i; return k; })();
console.log(`répétition : images ${start} → ${peak} → ${end} sur ${S.length} (signal ${lo.toFixed(2)}…${hi.toFixed(2)})`);
let R = F.slice(start, end + 1);
// boucle propre : la dernière image rejoint la première (fondu sur les 6 dernières)
const n = R.length; for (let k = 0; k < 6 && k < n; k++) { const w = (6 - k) / 7, i = n - 1 - k; R[i] = R[i].map((p, j) => [...V.add(V.mul(p, 1 - w * (1 - k / 6)), V.mul(R[0][j], w * (1 - k / 6))), p[3]]); }

// 5. directions des os dans le repère du monde aligné (x gauche du corps, y haut, z avant)
const sym = opt.sym === '1';
const frames = R.map(f => {
  const hipC = V.mid(f[I.hipL], f[I.hipR]), shC = V.mid(f[I.shL], f[I.shR]), ear = V.mid(f[I.earL], f[I.earR]);
  const d = (a, b) => V.norm(V.sub(f[b], f[a]));
  let o = { up: V.norm(V.sub(shC, hipC)), right: V.norm(V.sub(f[I.hipL], f[I.hipR])), shr: V.norm(V.sub(f[I.shL], f[I.shR])), head: V.norm(V.sub(ear, shC)),
    armL: d(I.shL, I.elL), foreL: d(I.elL, I.wrL), armR: d(I.shR, I.elR), foreR: d(I.elR, I.wrR), thighL: d(I.hipL, I.knL), shinL: d(I.knL, I.anL), thighR: d(I.hipR, I.knR), shinR: d(I.knR, I.anR),
    footL: d(I.heL, I.toL), footR: d(I.heR, I.toR) };
  if (opt.side) {   // vue de profil : le côté proche de la caméra est bien vu, on le recopie en miroir sur l'autre
    const m = v => [-v[0], v[1], v[2]], A = opt.side, Bs = A === 'L' ? 'R' : 'L';
    // la profondeur d'une vue de profil est la largeur du corps : elle est mal lue. On garde le geste dans son plan, avec un léger écart naturel.
    if (opt.plane) { const sg = A === 'L' ? 1 : -1; for (const [k, x] of [['arm', 0.1], ['fore', 0.04], ['thigh', 0.08], ['shin', 0.02]]) o[k + A] = V.norm([sg * x, o[k + A][1], o[k + A][2]]); }
    for (const k of ['arm', 'fore', 'thigh', 'shin', 'foot']) o[k + Bs] = m(o[k + A]);
    o.up = V.norm([0, o.up[1], o.up[2]]); o.head = V.norm([0, o.head[1], o.head[2]]); o.right = [1, 0, 0]; o.shr = [1, 0, 0];
  }
  if (sym) { const m = v => [-v[0], v[1], v[2]], av = (l, r) => V.norm(V.add(l, m(r)));
    for (const k of ['arm', 'fore', 'thigh', 'shin', 'foot']) { const l = av(o[k + 'L'], o[k + 'R']); o[k + 'L'] = l; o[k + 'R'] = m(l); }
    o.up = V.norm([0, o.up[1], o.up[2]]); o.head = V.norm([0, o.head[1], o.head[2]]); o.right = [1, 0, 0]; o.shr = [1, 0, 0]; }
  return o;
});
const q = v => v.map(x => Math.round(x * 1000) / 1000);
const KEYS = ['up', 'right', 'shr', 'head', 'armL', 'foreL', 'armR', 'foreR', 'thighL', 'shinL', 'thighR', 'shinR', 'footL', 'footR'];
mkdirSync('src/three/clips', { recursive: true });
writeFileSync(`src/three/clips/${id}.json`, JSON.stringify({ id, fps: raw.fps, peak: (peak - start) / Math.max(1, end - start), keys: KEYS, frames: frames.map(o => KEYS.flatMap(k => q(o[k]))), source: opt.source ?? '', author: opt.author ?? 'Goulart', licence: 'CC BY-SA 4.0' }));
console.log(`src/three/clips/${id}.json : ${frames.length} images, sommet à ${(100 * (peak - start) / Math.max(1, end - start)).toFixed(0)} %`);
