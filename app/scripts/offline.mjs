// Contrôle hors ligne et sauvegarde sur la version construite : node scripts/offline.mjs <url de base> [photo.png]
import { createRequire } from 'node:module';
import fs from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.PW || process.env.HOME + '/projects/monteur-ia/tools/node_modules/playwright-core');
async function onboard(page, name) {
  await page.click('.wz-next');
  await page.fill('input[placeholder="Prénom"]', name);
  for (let i = 0; i < 9; i++) {
    if (await page.$('.big-nums')) { const f = await page.$$('.big-nums input'); await f[0].fill('24'); await f[1].fill('180'); await f[2].fill('74'); }
    await page.click('.wz-next'); await page.waitForTimeout(120);
  }
  await page.waitForSelector('.tabs');
}
const base = process.argv[2], photo = process.argv[3];
const browser = await chromium.launch({
  executablePath: process.env.HOME + '/.cache/ms-playwright/chromium_headless_shell-1248/chrome-headless-shell-linux64/chrome-headless-shell',
  args: ['--no-sandbox', '--use-gl=angle', '--use-angle=gl', '--ignore-gpu-blocklist'],
  env: { ...process.env, GALLIUM_DRIVER: 'd3d12', LD_LIBRARY_PATH: '/usr/lib/wsl/lib' },
});
const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, acceptDownloads: true });
const page = await ctx.newPage();
const errors = []; page.on('pageerror', e => errors.push(String(e)));
const ok = (name, cond) => console.log((cond ? 'OK   ' : 'ÉCHEC') + ' ' + name);

await page.goto(base); await page.waitForSelector('.welcome');
await onboard(page, 'Hors ligne');
ok('première fois : poids de départ proposé selon le poids du corps', (await page.isEnabled('.set-row .check')) && /commence vers \d/.test(await page.innerText('.hint.trouver')));
await page.click('.set-row .stepper button[aria-label=plus] >> nth=0');
await page.click('.set-row .check'); await page.click('text=Passer'); await page.click('text=Terminer la séance'); await page.waitForSelector('text=Séance enregistrée');
await page.evaluate(() => navigator.serviceWorker.ready); await page.waitForTimeout(3000);

// 1. hors ligne : l'application et une animation se rechargent
await ctx.setOffline(true);
await page.reload(); await page.waitForSelector('.tabs', { timeout: 15000 });
ok('application rechargée hors ligne', true);
ok('séance gardée après rechargement', (await page.textContent('.hero h1')).includes('Séance B'));
await page.click('.tabs >> text=Programme'); await page.click('ul.click li >> nth=0');
await page.waitForFunction(() => document.querySelector('.cue') && !document.querySelector('.cue').textContent.includes('Chargement'), null, { timeout: 20000 }).then(() => ok('animation 3D hors ligne', true), () => ok('animation 3D hors ligne', false));
await page.click('.back');
await ctx.setOffline(false);

// 2. sauvegarde, effacement, restauration
await page.click('.tabs >> text=Réglages');
const [dl] = await Promise.all([page.waitForEvent('download'), page.click('text=Sauvegarder')]);
const file = await dl.path(); const json = JSON.parse(fs.readFileSync(file, 'utf8'));
ok('sauvegarde : 1 séance et le profil', json.logs.length === 1 && json.profile.name === 'Hors ligne');
page.once('dialog', d => d.accept()); await page.click('text=Effacer ce compte'); await page.waitForSelector('text=Commencer');
await onboard(page, 'Autre');
await page.click('.tabs >> text=Réglages');
await page.setInputFiles('label.btn input[type=file]', file); await page.waitForSelector('text=Sauvegarde restaurée');
ok('restauration : séance revenue', (await page.textContent('.hero p')).startsWith('1 séance'));
const bad = file + '.bad.json'; fs.writeFileSync(bad, 'pas du json');
await page.setInputFiles('label.btn input[type=file]', bad); await page.waitForSelector('text=pas une sauvegarde valide');
ok('fichier invalide refusé, données gardées', (await page.textContent('.hero p')).startsWith('1 séance'));

// 3. photo
if (photo) {
  await page.click('.tabs >> text=Mon corps');
  await page.setInputFiles('.pickphoto >> nth=0 >> input', photo); await page.click('text=Analyser');
  await page.waitForFunction(() => document.body.innerText.includes('Tes mesures') || document.querySelector('.warn'), null, { timeout: 60000 }).catch(() => {});
  const txt = await page.evaluate(() => document.body.innerText);
  console.log(txt.includes('Tes mesures') ? 'OK    photo analysée : ' + txt.match(/Épaules \/ hanches\s*([\d,]+)/)?.[1] : 'INFO  photo : ' + (await page.textContent('.warn').catch(() => 'aucun message')));
}
console.log(errors.length ? 'ERREURS:\n' + [...new Set(errors)].join('\n') : 'aucune erreur de page');
await browser.close();
