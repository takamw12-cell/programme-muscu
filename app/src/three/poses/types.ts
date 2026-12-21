import * as THREE from 'three';
import type { Rig } from '../rig';
import type { Props } from '../props';

export interface PoseDef {
  camera: { az: number; swing: number; height: number; dist: number; lookY: number; lookZ?: number };
  /** durées : aller (t 0→1), tenue, retour (t 1→0), repos */
  phases: [number, number, number, number];
  cues: [string, string, string, string];
  /** phase d'effort : 'out' = pendant l'aller, 'back' = pendant le retour */
  effort: 'out' | 'back';
  pathOffset?: THREE.Vector3;
  setup(p: Props, rig: Rig): any;
  /** Pose le corps et le matériel à l'instant t. Rend le point dont on trace le trajet. */
  apply(t: number, rig: Rig, s: any, ph?: number): THREE.Vector3 | null;
  /** mouvement capturé : le temps avance sans lissage, la vitesse vient de la vraie personne */
  linear?: boolean;
}
export const v = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
export const lerp = THREE.MathUtils.lerp;
export const rad = THREE.MathUtils.degToRad;
export const SIDES = [['L', 1], ['R', -1]] as const;
export const mid = (a: THREE.Vector3, b: THREE.Vector3) => a.clone().add(b).multiplyScalar(0.5);
