import * as THREE from 'three';
import type { Rig, Hold } from './rig';

/** Clip capturé sur une vraie personne (scripts/mocap.mjs puis scripts/clip-build.mjs) : directions des os, une répétition. */
export interface Clip { id: string; fps: number; peak: number; keys: string[]; frames: number[][]; source?: string; author?: string; licence?: string }
export interface ClipOptions {
  /** 'pieds' : debout, les pieds restent au sol ; sinon position fixe du bassin (assis, couché) */
  anchor: 'pieds' | THREE.Vector3;
  hold?: Hold; closed?: number;
  /** false : les jambes ne viennent pas du clip (vidéo cadrée au-dessus des genoux) : debout, pieds écartés */
  legs?: boolean;
  /** amplitude du mouvement gardée (1 = telle que filmée) */
  lean?: number;
}
const V = () => new THREE.Vector3();

/** Lit le clip à l'instant u (0 = départ, clip.peak = sommet, 1 = retour) et pose le corps. Rend les centres de prise des mains. */
export function playClip(clip: Clip, u: number, rig: Rig, o: ClipOptions): { L: THREE.Vector3; R: THREE.Vector3; hips: THREE.Vector3 } {
  const n = clip.frames.length, x = THREE.MathUtils.clamp(u, 0, 1) * (n - 1), i0 = Math.floor(x), i1 = Math.min(n - 1, i0 + 1), k = x - i0;
  const get = (key: string) => { const j = clip.keys.indexOf(key) * 3, a = clip.frames[i0], b = clip.frames[i1]; return V().set(a[j] + (b[j] - a[j]) * k, a[j + 1] + (b[j + 1] - a[j + 1]) * k, a[j + 2] + (b[j + 2] - a[j + 2]) * k).normalize(); };
  const L = rig.len, up = get('up'), right = get('right');
  const start = o.anchor === 'pieds' ? V().set(0, L.hipY, 0) : o.anchor.clone();
  rig.setHipsBasis(start, right, up);
  rig.headDir(get('head'));
  if (o.legs === false) { rig.leg('L', V().set(0.14, L.ankleY, 0), V().set(0.2, 0, 1), 0, 0.2); rig.leg('R', V().set(-0.14, L.ankleY, 0), V().set(-0.2, 0, 1), 0, -0.2); }
  const aL = o.legs === false ? V() : rig.legFK('L', get('thighL'), get('shinL'), get('footL')), aR = o.legs === false ? V() : rig.legFK('R', get('thighR'), get('shinR'), get('footR'));
  if (o.anchor === 'pieds' && o.legs !== false) {
    // les pieds restent posés : le bassin se place au-dessus du milieu des chevilles, la cheville la plus basse au sol
    const mid = aL.clone().add(aR).multiplyScalar(0.5);
    rig.moveHips(V().set(-mid.x, L.ankleY - Math.min(aL.y, aR.y), -mid.z));
  }
  const gL = rig.armFK('L', get('armL'), get('foreL'), o.closed ?? 1, o.hold ?? 'pro'), gR = rig.armFK('R', get('armR'), get('foreR'), o.closed ?? 1, o.hold ?? 'pro');
  return { L: gL, R: gR, hips: rig.pos('Hips') };
}
/** Instant du clip pour la phase de l'animation : aller (0), tenue (1), retour (2), repos (3). */
export const clipTime = (clip: Clip, t: number, ph: number) => (ph <= 1 ? clip.peak * t : clip.peak + (1 - clip.peak) * (1 - t));
