// Captures fiables des démonstrations : node scripts/shot.mjs <dossier> <LxH> <t> <id[&options][:az]>...   (serveur sur :5199)
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW || process.env.HOME + '/projects/monteur-ia/tools/node_modules/playwright-core');
const [dir, size, t, ...items] = process.argv.slice(2), [w, h] = size.split('x').map(Number);
const browser = await chromium.launch({ executablePath: process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=gl', '--ignore-gpu-blocklist'], env: { ...process.env, GALLIUM_DRIVER: 'd3d12', LD_LIBRARY_PATH: '/usr/lib/wsl/lib' } });
const ctx = await browser.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: 1 });
let n = 0; const jobs = items.map((a, i) => [a, i]);
async function worker() {
  const page = await ctx.newPage();
  for (let j; (j = jobs.shift());) {
    const [a, i] = j, k = a.lastIndexOf(':'), id = k > 0 ? a.slice(0, k) : a, az = k > 0 ? '&az=' + a.slice(k + 1) : '';
    for (let tries = 0; tries < 3; tries++) {
      try { await page.goto(`http://localhost:5199/?shot=${id}&t=${t}${az}`); await page.waitForFunction('window.__shotReady === true', null, { timeout: 30000 }); await page.waitForTimeout(500); break; } catch { if (tries === 2) console.log('ÉCHEC', a); }
    }
    await page.screenshot({ path: `${dir}/${String(i + 1).padStart(2, '0')}${process.env.NAMED ? '-' + id.split('&')[0] : ''}.png` }); n++;
  }
  await page.close();
}
await Promise.all([worker(), worker(), worker()]);
await browser.close();
