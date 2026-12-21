import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';

const steel = new THREE.MeshStandardMaterial({ color: 0xd5dbe6, roughness: 0.25, metalness: 1 });
const rubber = new THREE.MeshStandardMaterial({ color: 0x14161c, roughness: 0.62, metalness: 0.05 });
const frameMat = new THREE.MeshStandardMaterial({ color: 0x4a5372, roughness: 0.32, metalness: 0.85 });
const padMat = new THREE.MeshStandardMaterial({ color: 0x2c303b, roughness: 0.8 });
const accent = new THREE.MeshStandardMaterial({ color: 0x2f7bff, roughness: 0.4, metalness: 0.2, emissive: 0x0b2a80, emissiveIntensity: 0.6 });

const cyl = (r: number, l: number, m: THREE.Material, axis: 'x' | 'y' | 'z' = 'x') => {
  const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 24), m);
  if (axis === 'x') o.rotation.z = Math.PI / 2; else if (axis === 'z') o.rotation.x = Math.PI / 2;
  o.castShadow = true; return o;
};
const rim = new THREE.MeshStandardMaterial({ color: 0x2b2f3a, roughness: 0.4, metalness: 0.3 });
const hub = new THREE.MeshStandardMaterial({ color: 0x9aa3b5, roughness: 0.3, metalness: 0.9 });
const leg = new THREE.MeshStandardMaterial({ color: 0x565f7c, roughness: 0.3, metalness: 0.85 });
// coins arrondis : coussins et montants ressemblent à du vrai matériel, pas à des cubes
const rbox = (w: number, h: number, d: number, m: THREE.Material) => { const r = Math.min(w, h, d) * (m === padMat ? 0.42 : 0.2); const o = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 4, Math.min(r, 0.03)), m); o.castShadow = true; o.receiveShadow = true; return o; };

export class Props {
  group = new THREE.Group();
  add<T extends THREE.Object3D>(o: T): T { this.group.add(o); return o; }

  /** Barre le long de X. plates : rayon des disques (0 = sans disque). */
  barbell(plates = 0.225, length = 2.0) {
    const g = new THREE.Group();
    g.add(cyl(0.014, length, steel));
    for (const s of [-1, 1]) {
      const sl = cyl(0.026, 0.36, steel); sl.position.x = s * (length / 2 - 0.18); g.add(sl);
      if (plates > 0) for (const [dx, r, w] of [[0.80, plates, 0.05], [0.86, plates, 0.05], [0.915, plates * 0.7, 0.035]] as const) {
        const x = s * dx * (length / 2);
        const p = cyl(r, w, rubber); p.position.x = x; g.add(p);
        const ring = cyl(r * 0.78, w + 0.006, rim); ring.position.x = x; g.add(ring);
        const face = cyl(r * 0.62, w + 0.01, rubber); face.position.x = x; g.add(face);
        const hb = cyl(r * 0.24, w + 0.016, hub); hb.position.x = x; g.add(hb);
      }
    }
    return this.add(g);
  }
  /** Haltère le long de X. */
  dumbbell() {
    const g = new THREE.Group();
    g.add(cyl(0.014, 0.26, steel));
    for (const s of [-1, 1]) { const h = cyl(0.058, 0.07, rubber); h.position.x = s * 0.115; g.add(h); const c = cyl(0.03, 0.076, hub); c.position.x = s * 0.115; g.add(c); }
    return this.add(g);
  }
  /** Poignée courte (barre de poulie) le long de X. */
  handle(length = 0.6) { return this.add(cyl(0.013, length, steel)); }
  box(w: number, h: number, d: number, x = 0, y = 0, z = 0, kind: 'pad' | 'frame' | 'accent' = 'pad') {
    const o = rbox(w, h, d, kind === 'pad' ? padMat : kind === 'frame' ? frameMat : accent); o.position.set(x, y, z); return this.add(o);
  }
  post(x: number, z: number, h: number, y0 = 0) { const o = cyl(0.03, h, frameMat, 'y'); o.position.set(x, y0 + h / 2, z); return this.add(o); }
  /** Banc : surface à hauteur `h`, dossier incliné de `incline` radians depuis l'horizontale (0 = plat). */
  bench(h = 0.44, zCenter = 0, length = 1.25, width = 0.3) {
    const g = new THREE.Group();
    const pad = rbox(width, 0.07, length, padMat); pad.position.set(0, h - 0.035, zCenter); g.add(pad);
    for (const dz of [-length / 2 + 0.12, length / 2 - 0.12]) { const l = rbox(0.06, h - 0.07, 0.06, leg); l.position.set(0, (h - 0.07) / 2, zCenter + dz); g.add(l); const ft = rbox(width * 1.5, 0.04, 0.07, leg); ft.position.set(0, 0.02, zCenter + dz); g.add(ft); }
    const rail = rbox(0.06, 0.05, length - 0.2, leg); rail.position.set(0, h - 0.095, zCenter); g.add(rail);
    return this.add(g);
  }
  /** Câble ou barre fine entre deux points, à mettre à jour avec stretch(). */
  cable() { const o = cyl(0.006, 1, steel, 'y'); o.castShadow = false; return this.add(o); }
  static stretch(o: THREE.Object3D, a: THREE.Vector3, b: THREE.Vector3) {
    const d = b.clone().sub(a), l = d.length() || 1e-4;
    o.position.copy(a).addScaledVector(d, 0.5);
    o.scale.set(1, l, 1);
    o.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize());
  }
  dispose() { this.group.traverse(o => { const m = o as THREE.Mesh; if (m.isMesh) m.geometry.dispose(); }); this.group.removeFromParent(); }
}
