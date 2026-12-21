// Cartes du corps (face + dos, muscles en rouge) : node scripts/maps.mjs   (serveur sur :5199)
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW || process.env.HOME + '/projects/monteur-ia/tools/node_modules/playwright-core');
const FF = process.env.HOME + '/projects/monteur-ia/tools/bin/ffmpeg', base = 'http://localhost:5199/', tmp = (process.env.TMPDIR || '/tmp') + '/maps-' + process.pid;
mkdirSync(tmp, { recursive: true }); mkdirSync('public/img/map', { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=gl', '--ignore-gpu-blocklist'], env: { ...process.env, GALLIUM_DRIVER: 'd3d12', LD_LIBRARY_PATH: '/usr/lib/wsl/lib' } });
const ctx = await browser.newContext({ viewport: { width: 300, height: 400 }, deviceScaleFactor: 1 });
const p0 = await ctx.newPage(); await p0.goto(base + '?map=');
const jobs = await p0.evaluate(async () => {
  const { EXERCISES } = await import('/src/data/exercises.ts'); const { SESSIONS } = await import('/src/data/sessions.ts');
  const ZONES = { jambes: ['quadriceps', 'ischios'], fessiers: ['fessiers'], pectoraux: ['pectoraux'], dos: ['dos', 'lombaires'], epaules: ['epaules'], bras: ['biceps', 'triceps'], abdos: ['abdos'], mollets: ['mollets'] };
  const out = Object.entries(ZONES).map(([k, m]) => ['zone-' + k, m]);
  // thème de chaque séance (voir SESSION_TITLE)
  out.push(['seance-A', ['quadriceps', 'pectoraux']], ['seance-B', ['ischios', 'fessiers', 'lombaires', 'epaules']], ['seance-C', ['quadriceps', 'dos', 'biceps']]);
  for (const [id, ex] of Object.entries(EXERCISES)) out.push(['ex-' + id, ex.primary]);
  out.push(['corps', []], ['douleur-genou', ['genou']], ['douleur-dos', ['lombaires']]);
  return out;
});
if (process.argv[2]) jobs.splice(0, jobs.length, ...jobs.filter(j => j[0].startsWith(process.argv[2])));
await p0.close();
async function worker() {
  const page = await ctx.newPage();
  for (let j; (j = jobs.shift());) {
    const [name, muscles] = j;
    for (const az of [0, 180]) { await page.goto(`${base}?map=${muscles.join(',')}&az=${az}`); await page.waitForFunction('window.__shotReady === true', null, { timeout: 30000 }); await page.waitForTimeout(350); await page.screenshot({ path: `${tmp}/${name}-${az}.png`, omitBackground: true }); }
    execFileSync(FF, ['-y', '-loglevel', 'error', '-i', `${tmp}/${name}-0.png`, '-i', `${tmp}/${name}-180.png`, '-filter_complex', '[0]crop=220:380:40:10[a];[1]crop=220:380:40:10[b];[a][b]hstack=2', '-c:v', 'libwebp', '-q:v', '82', `public/img/map/${name}.webp`]);
  }
  await page.close();
}
await Promise.all([worker(), worker(), worker(), worker()]);
await browser.close(); rmSync(tmp, { recursive: true });
console.log('cartes faites');
