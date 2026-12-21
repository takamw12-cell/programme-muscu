import * as THREE from 'three';
import type { BodyShape } from '../logic/shape';

/** Donne sa forme au corps : chaque sommet s'écarte de son os (bras, jambes) ou de l'axe du tronc, une fois, au repos.
 *  Le ventre du muscle gonfle plus que les articulations, donc les jointures et les raccords avec les mains et les pieds restent propres. */
export function applyShape(mesh: THREE.SkinnedMesh, shape: BodyShape) {
  const g = mesh.geometry, src = g.getAttribute('position'), si = g.getAttribute('skinIndex'), sw = g.getAttribute('skinWeight');
  // positions en nombres flottants : le fichier compressé les range en entiers
  const pos = new THREE.Float32BufferAttribute(src.count * 3, 3);
  for (let i = 0; i < src.count; i++) pos.setXYZ(i, src.getX(i), src.getY(i), src.getZ(i));
  g.setAttribute('position', pos);
  const comp = (a: typeof si, v: number, k: number) => (k === 0 ? a.getX(v) : k === 1 ? a.getY(v) : k === 2 ? a.getZ(v) : a.getW(v));
  const bones = mesh.skeleton.bones, name = (b: THREE.Bone) => b.name.replace(/^mixamorig:?/, '');
  // au repos, la position réelle d'un sommet est : matrice de l'os × matrice inverse de liaison × position (la même pour tous les os).
  // On ne passe pas par la matrice du maillage : le fichier compressé range les positions en entiers et met l'échelle dans les matrices de liaison.
  bones[0].updateWorldMatrix(true, false);
  const M = bones[0].matrixWorld.clone().multiply(mesh.skeleton.boneInverses[0]), inv = M.clone().invert();
  const head = bones.map(b => b.getWorldPosition(new THREE.Vector3()));
  const tail = bones.map((b, i) => { const c = b.children.find(o => (o as THREE.Bone).isBone); return c ? c.getWorldPosition(new THREE.Vector3()) : head[i].clone(); });
  type Rule = { limb?: number; x?: number; z?: number };
  const rules: Rule[] = bones.map(b => {
    const n = name(b);
    if (/^(Left|Right)Arm$/.test(n)) return { limb: shape.arm };
    if (/ForeArm$/.test(n)) return { limb: shape.fore };
    if (/UpLeg$/.test(n)) return { limb: shape.thigh };
    if (/^(Left|Right)Leg$/.test(n)) return { limb: shape.calf };
    if (n === 'Hips') return { x: shape.hipsX, z: shape.hipsZ };
    if (n === 'Spine') return { x: shape.waistX, z: shape.waistZ };
    if (n === 'Spine1') return { x: shape.midX, z: shape.midZ };
    if (n === 'Spine2' || /Shoulder$/.test(n)) return { x: shape.chestX, z: shape.chestZ };
    if (n === 'Neck') return { x: shape.neck, z: shape.neck };
    return {};
  });
  const spineZ = (() => { const i = bones.findIndex(b => name(b) === 'Spine1'); return i >= 0 ? head[i].z : 0; })();
  const p = new THREE.Vector3(), out = new THREE.Vector3(), q = new THREE.Vector3(), ab = new THREE.Vector3(), t = new THREE.Vector3();
  for (let v = 0; v < pos.count; v++) {
    p.fromBufferAttribute(pos, v).applyMatrix4(M); out.set(0, 0, 0); let tot = 0;
    for (let k = 0; k < 4; k++) {
      const w = comp(sw, v, k); if (w <= 0) continue;
      const b = comp(si, v, k), r = rules[b]; tot += w; t.copy(p);
      if (r.limb !== undefined) {
        ab.subVectors(tail[b], head[b]); const u = THREE.MathUtils.clamp(q.subVectors(p, head[b]).dot(ab) / Math.max(ab.lengthSq(), 1e-9), 0, 1);
        q.copy(head[b]).addScaledVector(ab, u);
        const kk = 1 + (r.limb - 1) * (0.38 + 0.62 * Math.pow(Math.sin(Math.PI * u), 0.7));
        t.sub(q).multiplyScalar(kk).add(q);
      } else if (r.x !== undefined) { t.x = p.x * r.x; t.z = spineZ + (p.z - spineZ) * r.z!; }
      out.addScaledVector(t, w);
    }
    if (tot > 0) { out.multiplyScalar(1 / tot).applyMatrix4(inv); pos.setXYZ(v, out.x, out.y, out.z); }
  }
  pos.needsUpdate = true; g.computeBoundingBox(); g.computeBoundingSphere();
}
