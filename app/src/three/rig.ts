import * as THREE from 'three';
import { applyShape } from './morph';
import type { BodyShape } from '../logic/shape';
import type { MuscleId } from '../data/exercises';

/** Noms d'os attendus (squelette Mixamo). Pour un autre modèle : changer BONE_PREFIX ou cette table. */
const BONE_PREFIX = /^mixamorig:?/;
export type Side = 'L' | 'R';
const SIDE = { L: 'Left', R: 'Right' } as const;

const V = () => new THREE.Vector3();
const Qn = () => new THREE.Quaternion();
const AX = new THREE.Vector3(1, 0, 0), AY = new THREE.Vector3(0, 1, 0), AZ = new THREE.Vector3(0, 0, 1);

/** ordre des masques de muscles dans le modèle (voir outils/make_human.py) */
const MASK_ORDER = ['quadriceps', 'fessiers', 'ischios', 'mollets', 'pectoraux', 'dos', 'epaules', 'biceps', 'triceps', 'abdos', 'lombaires', 'genou'];

export interface Rig {
  root: THREE.Object3D;
  len: { thigh: number; shin: number; torso: number; upperArm: number; foreArm: number; hipX: number; ankleY: number; hipY: number; shoulderY: number; shoulderX: number; hipDrop: number };
  reset(): void;
  /** Place le bassin (position monde de l'os Hips) et l'oriente : pitch = penché vers l'avant. */
  setHips(pos: THREE.Vector3, pitch?: number, roll?: number, yaw?: number): void;
  bendSpine(pitch: number, twist?: number): void;
  head(pitch: number): void;
  leg(side: Side, ankle: THREE.Vector3, pole: THREE.Vector3, footPitch?: number, footYaw?: number): void;
  /** La main serre le point `grip` (centre de la poignée). */
  /** hold : sens de la prise. 'pro' = pouces vers l'intérieur sur une barre (défaut), 'sup' = paumes vers le haut, 'neutre' = prise marteau, ou la direction index -> auriculaire. */
  arm(side: Side, grip: THREE.Vector3, pole: THREE.Vector3, closed?: number, hold?: Hold): void;
  pos(bone: string): THREE.Vector3;
  shoulder(side: Side): THREE.Vector3;
  hipJoint(side: Side): THREE.Vector3;
  /** Mouvement capturé : pose le bassin d'après sa droite et la direction du buste (repère du monde). */
  setHipsBasis(pos: THREE.Vector3, right: THREE.Vector3, up: THREE.Vector3): void;
  moveHips(delta: THREE.Vector3): void;
  /** Jambe en directions : cuisse puis tibia ; le pied reste à plat, tourné comme `foot` (vue de dessus). */
  legFK(side: Side, thigh: THREE.Vector3, shin: THREE.Vector3, foot?: THREE.Vector3): THREE.Vector3;
  /** Bras en directions : bras puis avant-bras ; ferme la main et rend le centre de la poignée. */
  armFK(side: Side, upper: THREE.Vector3, fore: THREE.Vector3, closed?: number, hold?: Hold): THREE.Vector3;
  headDir(dir: THREE.Vector3): void;
  /** respiration : un léger mouvement du buste et de la tête, pour un geste vivant */
  breathe(time: number): void;
  /** vue anatomique : tous les muscles se dessinent sous la peau */
  anatomy(on: boolean): void;
  highlight(muscles: MuscleId[], level: number, color: 'red' | 'green'): void;
}

const GQ = (k: string, d: number) => { const v = new URLSearchParams(globalThis.location?.search ?? '').get(k); return v === null ? d : +v; };   // réglages d'essai de la prise
export type Hold = 'pro' | 'sup' | 'neutre' | THREE.Vector3;
export function createRig(scene: THREE.Object3D, shape?: BodyShape): Rig {
  const B: Record<string, THREE.Bone> = {};
  const hl = {
    uTop: { value: shape?.top ?? 0 },
    uAll: { value: 0 },
    uHL: { value: 0 }, uHLColor: { value: new THREE.Color(0xff2a3c) },
    uM0: { value: new THREE.Vector3() }, uM1: { value: new THREE.Vector3() }, uM2: { value: new THREE.Vector3() }, uM3: { value: new THREE.Vector3() },
  };
  // style dessin (manga) : aplats de gris, contour noir ; la couleur par sommet porte le relief (R), le short (G), cheveux et chaussures (B)
  const steps = new THREE.DataTexture(new Uint8Array([70, 70, 70, 255, 150, 150, 150, 255, 215, 215, 215, 255, 255, 255, 255, 255]), 4, 1, THREE.RGBAFormat);
  steps.minFilter = steps.magFilter = THREE.NearestFilter; steps.colorSpace = THREE.NoColorSpace; steps.needsUpdate = true;
  // Style dessiné en gris : aplats de gris (3 tons), contour à l'encre, détails de la texture en noir et blanc.
  // Les muscles sont sous la peau : seul le muscle travaillé apparaît, en rouge, à travers elle.
  const VERT_COMMON = `#include <common>\nattribute vec3 _m0;attribute vec3 _m1;attribute vec3 _m2;attribute vec3 _m3;uniform vec3 uM0;uniform vec3 uM1;uniform vec3 uM2;uniform vec3 uM3;varying float vHL;`;
  const VERT_HL = `#include <skinning_vertex>\n        vHL = dot(_m0, uM0) + dot(_m1, uM1) + dot(_m2, uM2) + dot(_m3, uM3);`;
  /** Matériau dessiné : la texture passe en gris, éclaircie (gain) ; `shorts` peint le short par la couleur des sommets. */
  const drawn = (map: THREE.Texture | null, o: { gain: number; lift?: number; tint?: number; shorts?: boolean; alphaTest?: number; stencil?: number }) => {
    const m = new THREE.MeshToonMaterial({ color: 0xffffff, gradientMap: steps, map, vertexColors: !!o.shorts, alphaTest: o.alphaTest ?? 0, side: o.alphaTest ? THREE.DoubleSide : THREE.FrontSide });
    m.onBeforeCompile = sh => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `
        float g = dot(diffuseColor.rgb, vec3(0.299, 0.587, 0.114));
        g = clamp(${(o.lift ?? 0).toFixed(3)} + g * ${o.gain.toFixed(3)}, 0.0, 1.0);
        diffuseColor.rgb = vec3(g, g * 0.975, g * 0.94) * ${(o.tint ?? 1).toFixed(3)};   // gris chaud
        #ifdef USE_COLOR
          // creux entre les muscles : ombre douce, puis trait d'encre dans les creux marqués
          diffuseColor.rgb *= 0.74 + 0.26 * smoothstep(0.22, 0.56, vColor.r);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.05, 0.055, 0.07), smoothstep(0.29, 0.2, vColor.r) * 0.8);
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.09, 0.095, 0.11), smoothstep(0.47, 0.53, vColor.g));   // short foncé
        #endif`);
    };
    m.stencilWrite = true; m.stencilRef = o.stencil ?? 0; m.stencilFunc = THREE.AlwaysStencilFunc; m.stencilZPass = THREE.ReplaceStencilOp;
    return m;
  };
  const STYLE = new URLSearchParams(globalThis.location?.search ?? '').get('style') ?? 'couleur';
  /** Matériau réaliste : la texture garde ses couleurs (ou un gris acier uni), éclairage doux, pas de contour. */
  const real = (map: THREE.Texture | null, o: { shorts?: boolean; alphaTest?: number; stencil?: number; steel?: number; cloth?: boolean; dark?: number }) => {
    const m = new THREE.MeshStandardMaterial({ color: 0xffffff, map: STYLE === 'acier' && !o.alphaTest ? null : map, roughness: STYLE === 'acier' ? 0.42 : 0.72, metalness: STYLE === 'acier' ? 0.35 : 0, vertexColors: !!o.shorts, alphaTest: o.alphaTest ?? 0, side: o.alphaTest ? THREE.DoubleSide : THREE.FrontSide, envMapIntensity: 0.5 });
    if (o.dark) { m.roughness = 0.95; m.envMapIntensity = 0.08; }   // cheveux mats : pas de reflet gris
    m.onBeforeCompile = sh => {
      sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', `
        ${o.cloth ? 'if (diffuseColor.a < 0.9) diffuseColor.rgb = mix(vec3(0.05, 0.055, 0.07), diffuseColor.rgb, diffuseColor.a * diffuseColor.a); diffuseColor.a = 1.0; { float mx = max(diffuseColor.r, max(diffuseColor.g, diffuseColor.b)), mn = min(diffuseColor.r, min(diffuseColor.g, diffuseColor.b)); if (mx - mn < 0.26) diffuseColor.rgb = min(diffuseColor.rgb, vec3(0.085, 0.09, 0.1)); }' : ''}   // tissu uni : les motifs gris clair deviennent du tissu foncé
        ${STYLE === 'acier' ? `diffuseColor.rgb = vec3(${(o.steel ?? 0.3).toFixed(3)}) * vec3(0.94, 0.97, 1.05);` : `diffuseColor.rgb *= ${(0.86 * (o.dark ?? 1)).toFixed(3)};`}
        #ifdef USE_COLOR
          diffuseColor.rgb *= 0.8 + 0.2 * smoothstep(0.24, 0.54, vColor.r);   // relief des muscles : les creux s'assombrissent
        #endif
        #ifdef USE_COLOR
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.035, 0.04, 0.06), smoothstep(0.47, 0.53, vColor.g));
        #endif`);
      if (STYLE !== 'acier' && !o.alphaTest) sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
        { float fr = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 3.2); totalEmissiveRadiance += diffuseColor.rgb * fr * 0.85 + vec3(0.5, 0.6, 0.8) * fr * 0.05; }`);
    };
    m.stencilWrite = true; m.stencilRef = o.stencil ?? 0; m.stencilFunc = THREE.AlwaysStencilFunc; m.stencilZPass = THREE.ReplaceStencilOp;
    return m;
  };
  const glow = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.5, metalness: 0.0, transparent: true, depthWrite: false, envMapIntensity: 0.4, stencilWrite: true, stencilRef: 1, stencilFunc: THREE.EqualStencilFunc });
  glow.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, hl);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', VERT_COMMON).replace('#include <skinning_vertex>', VERT_HL)
      // le muscle est avancé de quelques centimètres vers la caméra : il passe devant la peau qui le couvre, pas devant le reste du corps
      .replace('#include <project_vertex>', `vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0);\n        mvPosition.xyz += normalize(-mvPosition.xyz) * 0.07;\n        gl_Position = projectionMatrix * mvPosition;`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float uHL;uniform float uAll;uniform vec3 uHLColor;varying float vHL;')
      .replace('#include <color_fragment>', `
        float hlk = smoothstep(0.42, 0.58, vHL) * uHL;
        if (hlk < 0.02 && uAll < 0.5) discard;
        // vue « muscles » : tout l'écorché en gris rosé, la cible en rouge
        diffuseColor.rgb = mix(vec3(0.36, 0.1, 0.1), uHLColor * 0.95, hlk); diffuseColor.a = mix(hlk * 0.93, 1.0, uAll);   // vue Muscles : rouge sombre partout, rouge vif sur la cible`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>\n        totalEmissiveRadiance += uHLColor * 0.3 * hlk;`);
  };

  let skeleton: THREE.Skeleton | undefined, body: THREE.SkinnedMesh | undefined;
  const skinned: THREE.SkinnedMesh[] = [], outer: THREE.SkinnedMesh[] = [];
  let muscles: THREE.SkinnedMesh | undefined;
  scene.traverse(o => {
    const any = o as any;
    if (any.isBone) B[o.name.replace(BONE_PREFIX, '')] = any;
    if (any.isSkinnedMesh) skinned.push(any);
  });
  for (const m of skinned) {
    const n = m.name.toLowerCase(), map = (m.material as THREE.MeshStandardMaterial).map ?? null;
    m.frustumCulled = false; m.castShadow = true;
    if (n.includes('muscle')) { muscles = m; m.material = glow; m.renderOrder = 2; m.castShadow = false; continue; }
    if (STYLE !== 'dessin') {
      if (n.includes('corps') || n.includes('body')) { body = m; skeleton = m.skeleton; m.material = real(map, { shorts: true, stencil: 1, steel: 0.34 }); }
      else if (n.includes('eyebrow') || n.includes('eyelash')) { m.material = real(map, { alphaTest: 0.35 }); m.castShadow = false; m.visible = STYLE !== 'acier'; }
      else if (n.includes('low-poly') || n.includes('eye')) { m.material = real(map, { alphaTest: 0.5 }); m.castShadow = false; m.visible = STYLE !== 'acier'; }
      else if (/^short0\d/.test(n) || n.includes('braid') || n.includes('afro') || n.includes('pony') || n.includes('hair')) m.material = real(map, { alphaTest: 0.45, steel: 0.08, dark: 0.3 });   // cheveux noirs
      else if (n.includes('shoe')) m.material = real(map, { steel: 0.6 });
      else m.material = real(map, { stencil: 1, steel: 0.07, cloth: true });
      continue;
    }
    if (n.includes('corps') || n.includes('body')) { body = m; skeleton = m.skeleton; m.material = drawn(map, { gain: 2.1, lift: 0.3, shorts: true, stencil: 1 }); outer.push(m); }
    else if (n.includes('eyebrow') || n.includes('eyelash')) { m.material = drawn(map, { gain: 0.5, alphaTest: 0.35 }); m.castShadow = false; }
    else if (n.includes('low-poly') || n.includes('eye')) { m.material = drawn(map, { gain: 1.1, alphaTest: 0.5 }); m.castShadow = false; }
    else if (/^short0\d/.test(n) || n.includes('braid') || n.includes('afro') || n.includes('pony') || n.includes('hair')) { m.material = drawn(map, { gain: 0.9, tint: 0.5, alphaTest: 0.45 }); outer.push(m); }
    else if (n.includes('shoe')) { m.material = drawn(map, { gain: 1.25, lift: 0.1 }); outer.push(m); }
    else { m.material = drawn(map, { gain: 1.0, tint: 0.5, stencil: 1 }); outer.push(m); }   // tenue : gris foncé
  }
  body ??= skinned[0]; skeleton ??= body?.skeleton;
  // contour à l'encre : chaque pièce est redessinée en noir, un peu gonflée, faces arrière seulement
  const ink = new THREE.MeshBasicMaterial({ color: 0x0a0b10, side: THREE.BackSide });
  ink.onBeforeCompile = sh => { sh.vertexShader = sh.vertexShader.replace('#include <skinning_vertex>', 'transformed += normalize(objectNormal) * 0.0042;\n#include <skinning_vertex>'); };
  for (const m of outer) { const hull = new THREE.SkinnedMesh(m.geometry, ink); hull.bind(m.skeleton, m.bindMatrix); hull.frustumCulled = false; m.parent!.add(hull); }
  scene.updateMatrixWorld(true);
  if (shape) for (const m of skinned) applyShape(m, shape);
  // taille 1,78 m, pieds sur le sol (y = 0)
  scene.updateMatrixWorld(true);
  let box = new THREE.Box3().setFromObject(scene);
  scene.scale.multiplyScalar(1.78 / (box.max.y - box.min.y));
  scene.updateMatrixWorld(true);
  box = new THREE.Box3().setFromObject(scene);
  scene.position.y -= box.min.y;
  scene.updateMatrixWorld(true);

  const wp = (o: THREE.Object3D) => o.getWorldPosition(V());
  const wq = (o: THREE.Object3D) => o.getWorldQuaternion(Qn());
  const bind = new Map<THREE.Bone, { p: THREE.Vector3; q: THREE.Quaternion }>();
  for (const k in B) bind.set(B[k], { p: B[k].position.clone(), q: B[k].quaternion.clone() });
  const bindW: Record<string, THREE.Quaternion> = {};
  for (const k of ['Hips', 'LeftFoot', 'RightFoot', 'LeftHand', 'RightHand']) bindW[k] = wq(B[k]);

  const d = (a: string, b: string) => wp(B[a]).distanceTo(wp(B[b]));
  const len = {
    thigh: d('LeftUpLeg', 'LeftLeg'), shin: d('LeftLeg', 'LeftFoot'), torso: wp(B.Neck).y - wp(B.Hips).y,
    upperArm: d('LeftArm', 'LeftForeArm'), foreArm: d('LeftForeArm', 'LeftHand'),
    hipX: Math.abs(wp(B.LeftUpLeg).x), ankleY: wp(B.LeftFoot).y, hipY: wp(B.Hips).y,
    shoulderY: wp(B.LeftArm).y, shoulderX: Math.abs(wp(B.LeftArm).x), hipDrop: wp(B.Hips).y - wp(B.LeftUpLeg).y,
  };

  function setWorldQuat(bone: THREE.Object3D, q: THREE.Quaternion) {
    bone.quaternion.copy(wq(bone.parent!).invert().multiply(q));
    bone.updateWorldMatrix(false, true);
  }
  function rotWorld(bone: THREE.Object3D, axis: THREE.Vector3, angle: number) {
    if (angle) setWorldQuat(bone, Qn().setFromAxisAngle(axis, angle).multiply(wq(bone)));
  }
  function aim(bone: THREE.Object3D, child: THREE.Object3D, dir: THREE.Vector3) {
    const cur = wp(child).sub(wp(bone)).normalize();
    setWorldQuat(bone, Qn().setFromUnitVectors(cur, dir.clone().normalize()).multiply(wq(bone)));
  }
  function ik2(a: THREE.Object3D, b: THREE.Object3D, c: THREE.Object3D, target: THREE.Vector3, pole: THREE.Vector3) {
    const A = wp(a), l1 = wp(b).distanceTo(A), l2 = wp(c).distanceTo(wp(b));
    const toT = target.clone().sub(A);
    const dist = THREE.MathUtils.clamp(toT.length(), Math.abs(l1 - l2) * 1.02 + 1e-4, (l1 + l2) * 0.999);
    const dir = toT.normalize();
    const ang = Math.acos(THREE.MathUtils.clamp((l1 * l1 + dist * dist - l2 * l2) / (2 * l1 * dist), -1, 1));
    const side = pole.clone().sub(dir.clone().multiplyScalar(pole.dot(dir)));
    if (side.lengthSq() < 1e-8) side.set(0, 0, 1);
    side.normalize();
    const mid = A.clone().addScaledVector(dir, Math.cos(ang) * l1).addScaledVector(side, Math.sin(ang) * l1);
    aim(a, b, mid.clone().sub(A));
    aim(b, c, A.clone().addScaledVector(dir, dist).sub(mid));
    return mid;
  }
  /** Repère de la prise : sens des doigts (fwd), largeur de la main le long de la poignée (across), normale de la paume (n). */
  function gripFrame(fd: THREE.Vector3, hold: Hold, s: number) {
    const across = hold === 'pro' ? new THREE.Vector3(s, 0, 0) : hold === 'sup' ? new THREE.Vector3(-s, 0, 0) : hold === 'neutre' ? fd.clone().cross(AX).multiplyScalar(-1) : hold.clone();
    if (across.lengthSq() < 1e-6) across.set(0, 0, -1);
    across.normalize();
    const fwd = fd.clone().addScaledVector(across, -fd.dot(across));
    if (fwd.lengthSq() < 1e-6) fwd.set(0, -1, 0);
    fwd.normalize();
    return { fwd, across, n: fwd.clone().cross(across).multiplyScalar(-s) };
  }
  /** Oriente la main sur la poignée et ferme les doigts. */
  function closeHand(S: string, s: number, fd: THREE.Vector3, hold: Hold, closed: number) {
    const h = B[S + 'Hand'], mid = B[S + 'HandMiddle1'], idx = B[S + 'HandIndex1'], pinky = B[S + 'HandPinky1'], g = gripFrame(fd, hold, s);
    const f0 = wp(mid).sub(wp(h)).normalize(), a0 = wp(pinky).sub(wp(idx)); a0.addScaledVector(f0, -a0.dot(f0)).normalize();
    const M0 = new THREE.Matrix4().makeBasis(f0, a0, f0.clone().cross(a0)), M1 = new THREE.Matrix4().makeBasis(g.fwd, g.across, g.fwd.clone().cross(g.across));
    setWorldQuat(h, Qn().setFromRotationMatrix(M1.multiply(M0.transpose())).multiply(wq(h)));
    curl(S, s, g.across, closed);
    return g;
  }
  /** Ferme les doigts autour de l'axe `across` (index -> auriculaire). */
  function curl(S: string, s: number, across: THREE.Vector3, closed: number) {
    const ANG = [GQ('a1', 1.2), GQ('a2', 1.6), GQ('a3', 0.9)];
    for (const fg of ['Index', 'Middle', 'Ring', 'Pinky']) for (const k of [1, 2, 3]) {
      const fb = B[S + 'Hand' + fg + k];
      if (fb) rotWorld(fb, across, s * ANG[k - 1] * closed);
    }
    // le pouce part du côté de l'index, passe devant la paume et se couche sur la poignée, face aux doigts
    const t1 = B[S + 'HandThumb1'], t2 = B[S + 'HandThumb2'], t3 = B[S + 'HandThumb3'], h = B[S + 'Hand'], mid = B[S + 'HandMiddle1'];
    if (!t1 || !t2 || !h || !mid || closed < 0.9) return;
    const fw = wp(mid).sub(wp(h)).normalize(), n = fw.clone().cross(across).multiplyScalar(-s);
    aim(t1, t2, fw.clone().multiplyScalar(GQ('p1f', 0.55)).addScaledVector(n, GQ('p1n', 0.8)).addScaledVector(across, GQ('p1a', -0.1)));
    const end = t3?.children[0] ?? null;
    if (t3) aim(t2, t3, fw.clone().multiplyScalar(GQ('p2f', 0.5)).addScaledVector(n, GQ('p2n', 0.45)).addScaledVector(across, GQ('p2a', 0.75)));
    if (t3 && end) aim(t3, end, fw.clone().multiplyScalar(0.1).addScaledVector(n, -0.2).addScaledVector(across, 1));
  }
  let hipsQ = Qn();

  const rig: Rig = {
    root: scene, len,
    reset() {
      for (const [b, s] of bind) { b.position.copy(s.p); b.quaternion.copy(s.q); }
      scene.updateMatrixWorld(true);
      hipsQ = Qn();
    },
    setHips(pos, pitch = 0, roll = 0, yaw = 0) {
      B.Hips.position.copy(B.Hips.parent!.worldToLocal(pos.clone()));
      B.Hips.updateWorldMatrix(false, true);
      hipsQ = Qn().setFromAxisAngle(AY, yaw).multiply(Qn().setFromAxisAngle(AZ, roll)).multiply(Qn().setFromAxisAngle(AX, pitch));
      setWorldQuat(B.Hips, hipsQ.clone().multiply(bindW.Hips));
    },
    bendSpine(pitch, twist = 0) {
      const ax = AX.clone().applyQuaternion(hipsQ), up = AY.clone().applyQuaternion(hipsQ);
      for (const n of ['Spine', 'Spine1', 'Spine2']) { rotWorld(B[n], ax, pitch / 3); rotWorld(B[n], up, twist / 3); }
    },
    head(pitch) {
      const ax = AX.clone().applyQuaternion(hipsQ);
      rotWorld(B.Neck, ax, pitch / 2); rotWorld(B.Head, ax, pitch / 2);
    },
    leg(side, ankle, pole, footPitch = 0, footYaw = 0) {
      const S = SIDE[side];
      ik2(B[S + 'UpLeg'], B[S + 'Leg'], B[S + 'Foot'], ankle, pole);
      setWorldQuat(B[S + 'Foot'], Qn().setFromAxisAngle(AY, footYaw).multiply(Qn().setFromAxisAngle(AX, footPitch)).multiply(bindW[S + 'Foot']));
    },
    arm(side, grip, pole, closed = 1, hold = 'pro') {
      const S = SIDE[side], s = side === 'L' ? 1 : -1;
      const a = B[S + 'Arm'], f = B[S + 'ForeArm'], h = B[S + 'Hand'];
      const mid = B[S + 'HandMiddle1'], idx = B[S + 'HandIndex1'], pinky = B[S + 'HandPinky1'];
      let elbow = ik2(a, f, h, grip, pole);
      if (!mid || !idx || !pinky || closed < 0.9) {
        // main ouverte ou posée : elle prolonge l'avant-bras
        const wrist = grip.clone().addScaledVector(grip.clone().sub(elbow).normalize(), -0.075);
        elbow = ik2(a, f, h, wrist, pole);
        if (mid) aim(h, mid, wrist.clone().sub(elbow));
        if (mid && idx && pinky && closed > 0) curl(S, s, wp(pinky).sub(wp(idx)).normalize(), closed * 0.55);
        return;
      }
      // prise fermée : la poignée passe devant la paume, à la base des doigts, et les doigts l'entourent
      const K = wp(mid).distanceTo(wp(h)) * GQ('gk', 0.98), OFF = GQ('go', 0.022);
      // La direction de l'avant-bras est lissée d'un passage à l'autre : sans cela, quand la main est près de l'épaule (squat),
      // le calcul saute d'une solution à l'autre et le bras se replie devant la poitrine.
      let fd = grip.clone().sub(elbow).normalize();
      for (let it = 0; it < 4; it++) {
        const g = gripFrame(fd, hold, s);
        elbow = ik2(a, f, h, grip.clone().addScaledVector(g.fwd, -K).addScaledVector(g.n, -OFF), pole);
        const now = wp(h).sub(elbow).normalize();
        fd = now.dot(fd) < 0.2 ? fd : fd.lerp(now, 0.5).normalize();   // un demi-tour brusque est refusé
      }
      closeHand(S, s, fd, hold, closed);
    },
    setHipsBasis(pos, right, up) {
      B.Hips.position.copy(B.Hips.parent!.worldToLocal(pos.clone())); B.Hips.updateWorldMatrix(false, true);
      const y = up.clone().normalize(), x = right.clone().addScaledVector(y, -right.dot(y)).normalize(), z = x.clone().cross(y);
      hipsQ = Qn().setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, y, z));
      setWorldQuat(B.Hips, hipsQ.clone().multiply(bindW.Hips));
    },
    moveHips(delta) { B.Hips.position.copy(B.Hips.parent!.worldToLocal(wp(B.Hips).add(delta))); B.Hips.updateWorldMatrix(false, true); },
    legFK(side, thigh, shin, foot) {
      const S = SIDE[side];
      aim(B[S + 'UpLeg'], B[S + 'Leg'], thigh); aim(B[S + 'Leg'], B[S + 'Foot'], shin);
      const yawF = foot ? Math.atan2(foot.x, foot.z) : 0;
      setWorldQuat(B[S + 'Foot'], Qn().setFromAxisAngle(AY, yawF).multiply(bindW[S + 'Foot']));
      return wp(B[S + 'Foot']);
    },
    armFK(side, upper, fore, closed = 1, hold = 'pro') {
      const S = SIDE[side], s = side === 'L' ? 1 : -1, h = B[S + 'Hand'], mid = B[S + 'HandMiddle1'];
      aim(B[S + 'Arm'], B[S + 'ForeArm'], upper); aim(B[S + 'ForeArm'], h, fore);
      const fd = fore.clone().normalize();
      if (!mid || closed < 0.9) { if (mid) aim(h, mid, fd); return wp(h).addScaledVector(fd, 0.08); }
      const g = closeHand(S, s, fd, hold, closed);
      return wp(h).addScaledVector(g.fwd, wp(mid).distanceTo(wp(h)) * GQ('gk', 0.98)).addScaledVector(g.n, GQ('go', 0.022));
    },
    headDir(dir) { if (B.Neck && B.Head) { aim(B.Neck, B.Head, dir); const top = B.Head.children.find(o => (o as THREE.Bone).isBone); if (top) aim(B.Head, top, dir); } },
    pos: bone => wp(B[bone]),
    shoulder: side => wp(B[SIDE[side] + 'Arm']),
    hipJoint: side => wp(B[SIDE[side] + 'UpLeg']),
    breathe(time) {
      const ax = AX.clone().applyQuaternion(hipsQ), a = Math.sin(time * 1.9) * 0.006;
      if (B.Spine1) rotWorld(B.Spine1, ax, a);
      if (B.Head) rotWorld(B.Head, ax, -a * 2.2 + Math.sin(time * 0.7) * 0.01);
    },
    anatomy(on) { hl.uAll.value = on && muscles ? 1 : 0; },
    highlight(muscles, level, color) {
      // chaque muscle a son masque dans le modèle (attributs _m0 à _m3, 3 muscles par attribut)
      const on = MASK_ORDER.map(m => (muscles as string[]).includes(m) ? 1 : 0);
      hl.uM0.value.set(on[0], on[1], on[2]); hl.uM1.value.set(on[3], on[4], on[5]); hl.uM2.value.set(on[6], on[7], on[8]); hl.uM3.value.set(on[9], on[10], on[11]);
      hl.uHL.value = level;
      hl.uHLColor.value.set(color === 'green' ? 0x1fe07a : 0xe0221c);
    },
  };
  if (import.meta.env.DEV) (globalThis as any).__rig = { B, rig, wp, skeleton, scene };
  return rig;
}
