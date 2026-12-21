// Vidéo de démonstration : node scripts/demo.mjs <dossier de sortie>
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW || process.env.HOME + '/projects/monteur-ia/tools/node_modules/playwright-core');
const out = process.argv[2], base = process.env.BASE || 'http://localhost:5199/';
const browser = await chromium.launch({
  executablePath: process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell',
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=gl', '--ignore-gpu-blocklist'],
  env: { ...process.env, GALLIUM_DRIVER: 'd3d12', LD_LIBRARY_PATH: '/usr/lib/wsl/lib' },
});
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, recordVideo: { dir: out, size: { width: 390, height: 844 } } });
const page = await ctx.newPage();
const wait = ms => page.waitForTimeout(ms);
// 1. questionnaire complet
await page.goto(base); await page.waitForSelector('.welcome'); await wait(1800);
await page.click('.wz-next'); await wait(500); await page.type('input[placeholder="Prénom"]', 'Edwin', { delay: 70 }); await wait(700);
for (let i = 1; i <= 9; i++) {
  if (await page.$('.big-nums')) { const f = await page.$$('.big-nums input'); await f[0].type('23', { delay: 60 }); await f[1].type('182', { delay: 60 }); await f[2].type('73', { delay: 60 }); }
  if (i === 5) { await wait(600); await page.click('.prow >> nth=2'); }
  if (i === 6) { await wait(500); await page.click('.zcard >> nth=2'); await wait(300); await page.click('.zcard >> nth=4'); }
  if (i === 9) { await wait(500); await page.click('.prow >> nth=0'); }
  await wait(1300); await page.click('.wz-next'); await wait(450);
}
await page.waitForSelector('.tabs'); await wait(1500);
// 2. une série, le repos
await page.click('.set-row .stepper button[aria-label=plus] >> nth=0'); await wait(250);
for (let k = 0; k < 7; k++) { await page.click('.set-row .stepper button[aria-label=plus] >> nth=0'); await wait(90); }
await page.click('.set-row .check'); await wait(2200); await page.click('text=Passer'); await wait(500);
// 3. les mouvements en 3D
for (const id of (process.env.IDS || 'squat,developpe-couche,tirage-vertical,curl-biceps,hip-thrust').split(',')) {
  await page.goto(base + '?sheet=' + id); await page.waitForSelector('.stage canvas'); await wait(5600);
  if (id === 'squat') { await page.mouse.wheel(0, 520); await wait(1800); }
}
// 4. programme, repas, corps
await page.goto(base + '?tab=programme'); await page.waitForSelector('.tabs'); await wait(1500); await page.mouse.wheel(0, 500); await wait(1500);
await page.goto(base + '?tab=food'); await page.waitForSelector('.tabs'); await wait(1500); await page.mouse.wheel(0, 420); await wait(1600); await page.mouse.wheel(0, 900); await wait(1600);
await page.goto(base + '?tab=body'); await page.waitForSelector('.tabs'); await wait(1500); await page.mouse.wheel(0, 500); await wait(1500);
await ctx.close(); await browser.close();
console.log('ok');
