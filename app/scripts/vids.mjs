// Vidéos de secours des exercices (public/vid/h et public/vid/f) : une boucle exacte du mouvement par exercice.
//   node scripts/vids.mjs [id ...]   (serveur sur :5199)
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, rmSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW || process.env.HOME + '/projects/monteur-ia/tools/node_modules/playwright-core');
const all = readdirSync('src/three/poses').map(f => f.replace('.ts', '')).filter(f => !['index', 'types'].includes(f) && !f.endsWith('.md'));
const ids = process.argv.slice(2).length ? process.argv.slice(2) : all, tmp = (process.env.TMPDIR || '/tmp') + '/vids-' + process.pid, FF = process.env.HOME + '/projects/monteur-ia/tools/bin/ffmpeg';
const browser = await chromium.launch({ executablePath: process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=gl', '--ignore-gpu-blocklist'], env: { ...process.env, GALLIUM_DRIVER: 'd3d12', LD_LIBRARY_PATH: '/usr/lib/wsl/lib' } });
const jobs = ids.flatMap(id => [['h', id], ['f', id]]);
async function worker() {
  for (let j; (j = jobs.shift());) {
    const [sx, id] = j, dir = `${tmp}/${sx}-${id}`; mkdirSync(dir, { recursive: true }); mkdirSync(`public/vid/${sx}`, { recursive: true });
    const ctx = await browser.newContext({ viewport: { width: 480, height: 640 }, deviceScaleFactor: 1, recordVideo: { dir, size: { width: 480, height: 640 } } });
    const page = await ctx.newPage();
    try {
      await page.goto(`http://localhost:5199/?shot=${id}&clean=1${sx === 'f' ? '&sexe=f' : ''}`); await page.waitForSelector('.stage canvas');
      await page.waitForFunction(() => { const c = document.querySelector('.cue'); return c && !c.textContent.includes('Chargement') && window.__cycle > 0; }, null, { timeout: 40000 });
      const cycle = await page.evaluate(() => window.__cycle);
      await page.waitForTimeout(1500 + cycle * 1000 + 700); await ctx.close();
      const f = `${dir}/` + readdirSync(dir)[0];
      // une période exacte du mouvement, prise à la fin de l'enregistrement : la boucle n'a pas de saut
      execFileSync(FF, ['-y', '-loglevel', 'error', '-sseof', `-${(cycle + 0.35).toFixed(2)}`, '-i', f, '-t', cycle.toFixed(2), '-vf', 'fps=24,format=yuv420p', '-an', '-c:v', 'libx264', '-profile:v', 'main', '-crf', '27', '-movflags', '+faststart', `public/vid/${sx}/${id}.mp4`]);
    } catch (e) { console.log('ÉCHEC', sx, id, String(e).slice(0, 120)); await ctx.close().catch(() => {}); }
  }
}
await Promise.all([worker(), worker()]);
await browser.close(); rmSync(tmp, { recursive: true, force: true });
console.log('vidéos :', readdirSync('public/vid/h').length, 'homme,', readdirSync('public/vid/f').length, 'femme');
