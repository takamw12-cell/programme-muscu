import type { Pt } from './measure';

let landmarker: any;
/** Détection sur le téléphone : le modèle et le moteur sont servis par l'application. Rien n'est envoyé. */
export async function detect(img: HTMLImageElement | ImageBitmap): Promise<Pt[] | undefined> {
  if (!landmarker) {
    const { FilesetResolver, PoseLandmarker } = await import('@mediapipe/tasks-vision');
    const base = import.meta.env.BASE_URL;
    const fileset = await FilesetResolver.forVisionTasks(`${base}pose/wasm`);
    landmarker = await PoseLandmarker.createFromOptions(fileset, {
      baseOptions: { modelAssetPath: `${base}pose/pose_landmarker_lite.task`, delegate: 'CPU' }, runningMode: 'IMAGE', numPoses: 1,
    });
  }
  const r = landmarker.detect(img);
  const lm = r?.landmarks?.[0];
  if (!lm) return undefined;
  const w = (img as any).naturalWidth ?? img.width, h = (img as any).naturalHeight ?? img.height;
  return lm.map((p: any) => ({ x: p.x * w, y: p.y * h, visibility: p.visibility }));
}
