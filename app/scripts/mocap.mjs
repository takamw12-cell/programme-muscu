// Capture de mouvement : lit les images d'une vidéo (public/_mocap/frames/<nom>/NNNN.jpg) avec MediaPipe Pose (modèle précis)
// et écrit les 33 points 3D par image.   node scripts/mocap.mjs <nom> <nombre d'images> <sortie.json>   (serveur sur :5199)
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW || process.env.HOME + '/projects/monteur-ia/tools/node_modules/playwright-core');
const [name, count, out] = process.argv.slice(2);
const browser = await chromium.launch({ executablePath: process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell', args: ['--no-sandbox'] });
const page = await browser.newPage(); page.on('pageerror', e => console.log('ERR', String(e).slice(0, 200)));
await page.goto('http://localhost:5199/?map=');
const frames = await page.evaluate(async ({ name, count }) => {
  const { FilesetResolver, PoseLandmarker } = await import('/node_modules/@mediapipe/tasks-vision/vision_bundle.mjs');
  const fileset = await FilesetResolver.forVisionTasks('/pose/wasm');
  const lm = await PoseLandmarker.createFromOptions(fileset, { baseOptions: { modelAssetPath: '/_mocap/pose_heavy.task', delegate: 'CPU' }, runningMode: 'IMAGE', numPoses: 1, minPoseDetectionConfidence: 0.4 });
  const out = [];
  for (let i = 1; i <= count; i++) {
    const bmp = await createImageBitmap(await (await fetch(`/_mocap/frames/${name}/${String(i).padStart(4, '0')}.jpg`)).blob());
    const r = lm.detect(bmp); bmp.close();
    const w = r?.worldLandmarks?.[0], p = r?.landmarks?.[0];
    out.push(w ? { w: w.map(q => [+q.x.toFixed(4), +q.y.toFixed(4), +q.z.toFixed(4), +(q.visibility ?? 0).toFixed(2)]), p: p.map(q => [+q.x.toFixed(4), +q.y.toFixed(4)]) } : null);
  }
  return out;
}, { name, count: +count });
await browser.close();
writeFileSync(out, JSON.stringify({ name, fps: 24, frames }));
console.log(name, frames.length, 'images,', frames.filter(Boolean).length, 'détectées');
