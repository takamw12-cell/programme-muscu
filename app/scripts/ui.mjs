// Captures d'écran pilotées : node scripts/ui.mjs <dossier de sortie>
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW || process.env.HOME + '/projects/monteur-ia/tools/node_modules/playwright-core');
async function onboard(page, name, snap = async () => {}) {
  await page.click('.wz-next');
  await page.fill('input[placeholder="Prénom"]', name);
  if (process.env.FEMME) await page.click('text=Une femme');
  for (let i = 0; i < 9; i++) {
    if (await page.$('.big-nums')) { const f = await page.$$('.big-nums input'); await f[0].fill('24'); await f[1].fill('180'); await f[2].fill('74'); }
    if (await page.$('.zgrid')) await page.click('.zcard >> nth=2');
    await snap('1-q' + (i + 1));
    await page.click('.wz-next'); await page.waitForTimeout(350);
  }
  await page.waitForSelector('.tabs');
}
const out = process.argv[2], base = process.env.BASE || 'http://localhost:5199/';
const browser = await chromium.launch({
  executablePath: process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell',
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=gl', '--ignore-gpu-blocklist'],
  env: { ...process.env, GALLIUM_DRIVER: 'd3d12', LD_LIBRARY_PATH: '/usr/lib/wsl/lib' },
});
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', e => errors.push(String(e)));
page.on('console', m => { if (m.type() === 'error') errors.push(m.text()); });
const snap = async (name, full = true) => { await page.waitForTimeout(500); await page.screenshot({ path: `${out}/${name}.png`, fullPage: full }); };

await page.goto(base); await page.waitForSelector('.welcome'); await page.waitForTimeout(800); await snap('1-q0', false);
await onboard(page, 'Edwin', n => snap(n, false));
await snap('2-aujourdhui-premiere-fois');
if (process.env.DEV !== '0') { await page.goto(base + '?seed=1'); await page.waitForSelector('.tabs'); }
await snap('3-aujourdhui');
// une série : l'exercice 1 est ouvert, on coche la série 1
await page.click('.set-row .check'); await page.waitForSelector('.rest'); await snap('4-repos', false);
await page.click('text=Voir le mouvement en 3D'); await page.waitForSelector('.stage canvas'); await page.waitForTimeout(1500); await page.click('.back');
console.log((await page.isVisible('.rest')) && (await page.locator('.set-row.done').count()) === 1 ? 'OK    repos et série gardés après la fiche 3D' : 'ÉCHEC repos ou série perdus après la fiche 3D');
await page.click('text=Passer');
for (const c of await page.$$('.set-row .check:not(.on)')) await c.click();
await page.click('text=Passer').catch(() => {});
await page.click('text=Terminer la séance'); await page.waitForSelector('text=Séance enregistrée'); await snap('5-fin', false);
await page.goto(base + '?tab=today'); await page.waitForSelector('.tabs'); await snap('6-seance-suivante');
for (const [t, label] of [['programme', 'Programme'], ['food', 'Manger'], ['body', 'Mon corps'], ['settings', 'Réglages']]) { await page.click(`.tabs >> text=${label}`); await snap('7-' + t); }
await page.click('.tabs >> text=Programme'); await page.click('ul.click li >> nth=0'); await page.waitForSelector('.stage canvas'); await page.waitForTimeout(2500); await snap('8-fiche', false);
await page.goto(base + '?tab=today'); await page.waitForSelector('.tabs'); await page.click('button.adv'); await page.waitForSelector('.coach');
await page.fill('.inline-form input >> nth=0', '74,5'); await page.click('text=Enregistrer'); await page.waitForTimeout(400); await snap('9-coach');
await page.click('.back'); await page.waitForSelector('.tabs');
console.log(errors.length ? 'ERREURS:\n' + [...new Set(errors)].join('\n') : 'aucune erreur console');
await browser.close();
