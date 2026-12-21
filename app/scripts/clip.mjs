// Courte vidéo des démonstrations : node scripts/clip.mjs <sortie.mp4> <id[&options]>...   (serveur sur :5199)
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdirSync, readdirSync, rmSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW || process.env.HOME + '/projects/monteur-ia/tools/node_modules/playwright-core');
const [out, ...ids] = process.argv.slice(2), tmp = (process.env.TMPDIR || '/tmp') + '/clip-' + process.pid; mkdirSync(tmp, { recursive: true });
const browser = await chromium.launch({ executablePath: process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=gl', '--ignore-gpu-blocklist'], env: { ...process.env, GALLIUM_DRIVER: 'd3d12', LD_LIBRARY_PATH: '/usr/lib/wsl/lib' } });
const parts = [];
for (const [i, id] of ids.entries()) {
  const ctx = await browser.newContext({ viewport: { width: 540, height: 760 }, deviceScaleFactor: 1, recordVideo: { dir: `${tmp}/${i}`, size: { width: 540, height: 760 } } });
  const page = await ctx.newPage(); await page.goto(`http://localhost:5199/?shot=${id}`); await page.waitForSelector('.stage canvas'); await page.waitForFunction(() => { const c = document.querySelector('.cue'); return c && !c.textContent.includes('Chargement'); }, null, { timeout: 40000 });
  await page.waitForTimeout(1200); const t0 = Date.now(); await page.waitForTimeout(6500); await ctx.close();
  const f = `${tmp}/${i}/` + readdirSync(`${tmp}/${i}`)[0]; parts.push(f);
}
await browser.close();
const FF = process.env.HOME + '/projects/monteur-ia/tools/bin/ffmpeg', ins = parts.flatMap(f => ['-sseof', '-6.3', '-i', f]);
execFileSync(FF, ['-y', '-loglevel', 'error', ...ins, '-filter_complex', parts.map((_, i) => `[${i}:v]fps=30,format=yuv420p[v${i}]`).join(';') + ';' + parts.map((_, i) => `[v${i}]`).join('') + `concat=n=${parts.length}:v=1[o]`, '-map', '[o]', '-c:v', 'libx264', '-crf', '21', '-movflags', '+faststart', out]);
rmSync(tmp, { recursive: true }); console.log(out);
