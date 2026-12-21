import * as THREE from 'three';
import type { MuscleId } from '../data/exercises';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { createRig, type Rig } from './rig';
import type { BodyShape } from '../logic/shape';
import { Props } from './props';
import { POSES, type PoseDef } from './poses';
import { EXERCISES } from '../data/exercises';

const glbCache = new Map<string, Promise<ArrayBuffer>>();
const loadGlb = (f: string) => { let p = glbCache.get(f); if (!p) { p = fetch(`${import.meta.env.BASE_URL}models/${f}.glb`).then(r => { if (!r.ok) throw new Error('modèle introuvable (' + r.status + ')'); return r.arrayBuffer(); }); p.catch(() => glbCache.delete(f)); glbCache.set(f, p); } return p; };

export interface StageOptions { shape?: BodyShape; onCue?: (html: string, effort: boolean) => void; freezeT?: number; freezeAz?: number; /** carte du corps : muscles à colorer, corps debout, sans décor */ map?: MuscleId[] }
export interface Stage { anatomy(on: boolean): void; setExercise(id: string): void; toggle(): boolean; slow(): boolean; dispose(): void; ready: Promise<void> }

let webglOk: boolean | undefined;
export function webglAvailable(): boolean {
  if (webglOk !== undefined) return webglOk;
  return (webglOk = probe());
}
function probe(): boolean {
  try { const c = document.createElement('canvas'); return !!(c.getContext('webgl2') || c.getContext('webgl')); } catch { return false; }
}

/** Pose debout pour les cartes du corps : bras un peu écartés, paumes vers les cuisses. */
const MAP_POSE: PoseDef = {
  camera: { az: 0, swing: 0, height: 0.95, dist: 3.75, lookY: 0.93 }, phases: [1, 1, 1, 1], cues: ['', '', '', ''], effort: 'out',
  setup: () => ({}),
  apply(_t, rig) {
    const L = rig.len;
    rig.setHips(new THREE.Vector3(0, L.hipY - 0.002, 0), 0);
    for (const [S, sg] of [['L', 1], ['R', -1]] as const) {
      rig.leg(S, new THREE.Vector3(sg * 0.17, L.ankleY, 0), new THREE.Vector3(sg * 0.15, 0, 1), 0, sg * 0.18);
      rig.arm(S, rig.shoulder(S).add(new THREE.Vector3(sg * 0.3, -(L.upperArm + L.foreArm) * 0.93, 0.03)), new THREE.Vector3(sg * 0.4, -0.2, -1), 0.35);
    }
    return null;
  },
};

// départ et arrêt très doux (courbe en S du 5e degré) : le geste accélère et freine comme un vrai mouvement contrôlé
const ease = (x: number) => x * x * x * (x * (6 * x - 15) + 10);

export function createStage(container: HTMLElement, opts: StageOptions = {}): Stage {
  const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: opts.freezeT !== undefined });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  const pm = new THREE.PMREMGenerator(renderer);
  const env = pm.fromScene(new RoomEnvironment(), 0.04); scene.environment = env.texture;
  scene.fog = new THREE.Fog(0x191c23, 8, 18);
  const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);

  const key = new THREE.SpotLight(0xfff2e2, 30, 0, 0.7, 0.6);
  key.position.set(2.5, 5, 3.5); key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0005; key.shadow.radius = 6;
  key.target.position.set(0, 0.8, 0); scene.add(key, key.target);
  const rimL = new THREE.DirectionalLight(0xdfe8ff, 2.4); rimL.position.set(-3, 2.5, -3);
  const rimR = new THREE.DirectionalLight(0xffe9d2, 1.8); rimR.position.set(3, 1.5, -3.5);
  scene.add(rimL, rimR, new THREE.HemisphereLight(0xffffff, 0x5a5f6c, 0.55));

  const floor = new THREE.Mesh(new THREE.PlaneGeometry(60, 60), new THREE.MeshStandardMaterial({ color: 0x25282f, roughness: 0.7 }));
  floor.rotation.x = -Math.PI / 2; floor.position.y = -0.03; floor.receiveShadow = true; scene.add(floor);
  const mat = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.03, 2.2), new THREE.MeshStandardMaterial({ color: 0x121419, roughness: 0.8, envMapIntensity: 0.2 }));
  mat.position.y = -0.015; mat.receiveShadow = true; scene.add(mat);
  if (opts.map) {
    floor.visible = mat.visible = false; scene.fog = null; rimL.intensity = 0.9; rimR.intensity = 0.7; key.intensity = 30;
    const front = new THREE.DirectionalLight(0xffffff, 1.6); front.position.set(1.5, 3, 5);
    const back = new THREE.DirectionalLight(0xffffff, 2.4); back.position.set(-1.5, 3, -5); scene.add(front, back);
  }

  const pathMat = new THREE.LineDashedMaterial({ color: 0xff3b4e, dashSize: 0.05, gapSize: 0.04, transparent: true, opacity: 0.9 });
  const pathLine = new THREE.Line(new THREE.BufferGeometry(), pathMat); pathLine.frustumCulled = false; scene.add(pathLine);
  const arrow = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.11, 20), new THREE.MeshBasicMaterial({ color: 0x35ff8a })); scene.add(arrow);

  let rig: Rig | undefined, pose: PoseDef | undefined, props: Props | undefined, state: any, exId = '';
  let clock = 0, last: number | null = null, playing = true, speed = 1, raf = 0, disposed = false, dragAz = 0, lastCue = '';
  const pathPts: THREE.Vector3[] = [];

  function resize() {
    const w = container.clientWidth || 1, h = container.clientHeight || 1;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  const ro = new ResizeObserver(resize); ro.observe(container);

  // tourner la vue avec le doigt
  let px: number | null = null;
  const el = renderer.domElement; el.style.touchAction = 'pan-y';
  el.addEventListener('pointerdown', e => { px = e.clientX; });
  const onUp = () => { px = null; };
  addEventListener('pointerup', onUp);
  el.addEventListener('pointermove', e => { if (px !== null) { dragAz -= (e.clientX - px) * 0.5; px = e.clientX; } });

  function mount(id: string) {
    exId = id; if (!rig) return;
    props?.dispose(); props = new Props(); scene.add(props.group);
    pose = opts.map ? MAP_POSE : POSES[id] ?? POSES['squat'];
    rig.reset(); state = pose.setup(props, rig);
    pathPts.length = 0;
    for (let i = 0; i <= 16; i++) { rig.reset(); const m = pose.apply(i / 16, rig, state); if (m) pathPts.push(m.clone().add(pose.pathOffset ?? new THREE.Vector3())); }
    pathLine.geometry.setFromPoints(pathPts); pathLine.computeLineDistances(); pathLine.visible = pathPts.length > 1;
    clock = 0; dragAz = 0; lastCue = '';
  }

  function frame(now: number) {
    if (disposed) return;
    raf = requestAnimationFrame(frame);
    if (!rig || !pose) return;
    if (last !== null && playing && !document.hidden) clock += Math.min(0.05, (now - last) / 1000) * speed;
    last = now;
    const [d0, d1, d2, d3] = pose.phases, tot = d0 + d1 + d2 + d3;
    (globalThis as any).__cycle = tot / speed;
    const u = clock % tot;
    let t: number, ph: number;
    const ez = pose.linear ? (x: number) => x : ease;
    if (u < d0) { t = ez(u / d0); ph = 0; } else if (u < d0 + d1) { t = 1; ph = 1; } else if (u < d0 + d1 + d2) { t = 1 - ez((u - d0 - d1) / d2); ph = 2; } else { t = 0; ph = 3; }
    if (opts.freezeT !== undefined) { t = opts.freezeT; ph = 0; }
    const effort = pose.effort === 'out' ? ph === 0 : ph === 2;
    rig.reset();
    const marker = pose.apply(t, rig, state, ph);
    if (opts.freezeT === undefined && !opts.map) rig.breathe(clock);
    const ex = EXERCISES[exId];
    const moving = ph === 0 || ph === 2;
    if (opts.map) rig.highlight(opts.map, 1, 'red');
    else rig.highlight(ex?.primary ?? [], 0.45 + 0.55 * t, 'red'); // le muscle ciblé est rouge partout ; le vert reste pour la flèche et le mot d'effort
    const col = effort ? 0x35ff8a : 0xff3b4e;
    pathMat.color.set(col); (arrow.material as THREE.MeshBasicMaterial).color.set(col);
    if (marker && pathPts.length > 1 && moving) {
      const dirOut = pathPts[pathPts.length - 1].clone().sub(pathPts[0]).normalize();
      const dir = ph === 0 ? dirOut : dirOut.negate();
      arrow.visible = true;
      arrow.position.copy(marker).add(pose.pathOffset ?? new THREE.Vector3()).addScaledVector(dir, 0.11);
      arrow.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    } else arrow.visible = false;
    if (opts.map) arrow.visible = pathLine.visible = false;
    const cue = pose.cues[ph];
    if (cue !== lastCue) { lastCue = cue; opts.onCue?.(cue, effort); }
    const c = pose.camera;
    const az = THREE.MathUtils.degToRad(opts.freezeAz ?? c.az + c.swing * Math.sin(clock * 0.33) + dragAz);
    const dist = c.dist * 0.8 * Math.max(1, 0.75 / camera.aspect);
    camera.position.set(Math.sin(az) * dist, c.height, Math.cos(az) * dist);
    camera.lookAt(0, c.lookY, c.lookZ ?? 0);
    renderer.render(scene, camera);
    if (opts.freezeT !== undefined) (window as any).__shotReady = true;
  }

  const ready = loadGlb(opts.shape?.top ? 'corps-f' : 'corps-h').then(buf => new Promise<void>((res, rej) => {
    new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).parse(buf.slice(0), '', g => {
      if (disposed) return res();
      scene.add(g.scene); rig = createRig(g.scene, opts.shape);
      if (exId) mount(exId);
      resize(); raf = requestAnimationFrame(frame); res();
    }, rej);
  }));

  return {
    ready,
    setExercise(id) { mount(id); },
    anatomy(on: boolean) { rig?.anatomy(on); },
    toggle() { playing = !playing; return playing; },
    slow() { speed = speed === 1 ? 0.35 : 1; return speed !== 1; },
    dispose() { disposed = true; removeEventListener('pointerup', onUp); cancelAnimationFrame(raf); ro.disconnect(); props?.dispose(); env.dispose(); pm.dispose(); renderer.dispose(); renderer.forceContextLoss(); el.remove(); },
  };
}
