// Analyse d'accessibilité (axe-core) de chaque écran : node scripts/audit.mjs [base]
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW || process.env.HOME + '/projects/monteur-ia/tools/node_modules/playwright-core');
const axeSrc = readFileSync('node_modules/axe-core/axe.min.js', 'utf8');
const base = process.argv[2] || 'http://localhost:5198/';
const browser = await chromium.launch({ executablePath: process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell', args: ['--no-sandbox', '--use-gl=angle', '--use-angle=gl', '--ignore-gpu-blocklist'], env: { ...process.env, GALLIUM_DRIVER: 'd3d12', LD_LIBRARY_PATH: '/usr/lib/wsl/lib' } });
const page = await (await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 })).newPage();
const errors = []; page.on('pageerror', e => errors.push(String(e))); page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
let total = 0, screens = 0;
async function check(name) {
  await page.waitForTimeout(450); await page.addScriptTag({ content: axeSrc });
  const r = await page.evaluate(async () => {
    const res = await window.axe.run(document, { runOnly: ['wcag2a', 'wcag2aa', 'best-practice'] });
    const broken = [...document.images].filter(i => i.complete && i.naturalWidth === 0 && getComputedStyle(i).display !== 'none').map(i => i.getAttribute('src'));
    const overflow = document.documentElement.scrollWidth > innerWidth + 1;
    const small = [...document.querySelectorAll('button,a,label.btn,[role=radio],[role=tab]')].filter(e => { const b = e.getBoundingClientRect(); return b.width > 0 && (b.height < 40 || b.width < 40) && !e.closest('.stepper'); }).map(e => (e.textContent || e.getAttribute('aria-label') || '').trim().slice(0, 20) + ' ' + Math.round(e.getBoundingClientRect().width) + 'x' + Math.round(e.getBoundingClientRect().height));
    return { v: res.violations.map(v => `${v.impact} ${v.id} ×${v.nodes.length} ${v.nodes[0].target.join(' ')}`), broken, overflow, small };
  });
  screens++; total += r.v.length + r.broken.length + (r.overflow ? 1 : 0) + r.small.length;
  console.log((r.v.length + r.broken.length + r.small.length || r.overflow ? 'DÉFAUTS ' : 'OK      ') + name);
  for (const x of r.v) console.log('   axe      ' + x);
  for (const x of r.broken) console.log('   image    ' + x);
  for (const x of r.small) console.log('   petit    ' + x);
  if (r.overflow) console.log('   déborde en largeur');
}
await page.goto(base); await page.waitForSelector('.welcome'); await check('accueil');
await page.click('.wz-next'); await page.fill('input[placeholder="Prénom"]', 'Test'); if (process.env.FEMME) await page.click('text=Une femme');
for (let i = 1; i <= 9; i++) {
  if (await page.$('.big-nums')) { const f = await page.$$('.big-nums input'); await f[0].fill('24'); await f[1].fill('180'); await f[2].fill('74'); }
  if (await page.$('.zgrid')) await page.click('.zcard >> nth=2');
  await check('question ' + i); await page.click('.wz-next');
}
await page.waitForSelector('.tabs'); await check('séance');
await page.click('.set-row .stepper button[aria-label=plus] >> nth=0'); await page.click('.set-row .check'); await check('séance, repos en cours'); await page.click('text=Passer');
for (const t of ['Programme', 'Mon corps', 'Manger', 'Réglages']) { await page.click(`.tabs >> text=${t}`); await check(t); }
await page.click('.tabs >> text=Programme'); await page.click('ul.click li >> nth=0'); await page.waitForSelector('.stage canvas'); await page.waitForTimeout(1500); await check('fiche exercice');
await page.click('.back'); await page.click('.tabs >> text=Séance'); await page.click('button.adv'); await page.waitForSelector('.coach'); await check('coach');
console.log(`\n${screens} écrans, ${total} défauts` + (errors.length ? '\nERREURS CONSOLE:\n' + [...new Set(errors)].join('\n') : ', aucune erreur console'));
await browser.close();
