import { describe, expect, it } from 'vitest';
import { existsSync } from 'node:fs';
import { EXERCISES, ZONE_LABEL } from '../src/data/exercises';
import { FOODS, FOODS_AFRO, sampleDays } from '../src/data/foods';
import { BODY } from '../src/data/bodymap';
import { SLUGS, ZONE_MUSCLES } from '../src/MuscleMap';

const has = (f: string) => existsSync(`public/img/${f}.webp`);
const DIETS = ['aucune', 'halal', 'vegetarien', 'sans-lactose'] as const, CUISINES = ['afrique', 'europe', 'mixte'] as const;

describe('images', () => {
  it('chaque repas de chaque régime et de chaque cuisine a une photo', () => {
    for (const d of DIETS) for (const c of CUISINES) for (const day of sampleDays(d, c)) for (const m of day.meals) expect(has(m.img), `${c}/${d}/${m.img}`).toBe(true);
  });
  it('chaque aliment a une photo', () => { for (const f of [...FOODS, ...FOODS_AFRO]) expect(has(f.img), f.img).toBe(true); });
  it('chaque exercice a une vignette, homme et femme', () => { for (const id of Object.keys(EXERCISES)) { expect(has(`ex/${id}`), id).toBe(true); expect(has(`ex-f/${id}`), id).toBe(true); } });
  it('chaque muscle et chaque zone existe sur les cartes du corps, homme et femme', () => {
    for (const g of ['h', 'f'] as const) for (const ms of [...Object.values(ZONE_MUSCLES), ...Object.values(EXERCISES).map(e => [...e.primary, ...e.secondary])]) for (const m of ms)
      for (const slug of SLUGS[m]) expect(BODY[`${g}f`].p[slug] ?? BODY[`${g}b`].p[slug], `${g}/${slug}`).toBeTruthy();
    expect(Object.keys(ZONE_MUSCLES).sort()).toEqual(Object.keys(ZONE_LABEL).sort());
  });
});
describe('repas', () => {
  it('cuisine camerounaise : 3 jours, 4 repas, au moins 100 g de protéines par jour sans régime', () => {
    const days = sampleDays('aucune', 'afrique'); expect(days).toHaveLength(3);
    for (const d of days) { expect(d.meals).toHaveLength(4); expect(d.meals.reduce((a, m) => a + m.protein, 0)).toBeGreaterThanOrEqual(100); }
  });
  it('cuisine mixte : 6 jours numérotés de 1 à 6', () => { expect(sampleDays('aucune', 'mixte').map(d => d.title)).toEqual(['Jour 1', 'Jour 2', 'Jour 3', 'Jour 4', 'Jour 5', 'Jour 6']); });
  it('végétarien : aucun repas ne contient de viande ni de poisson', () => {
    for (const c of CUISINES) for (const day of sampleDays('vegetarien', c)) for (const m of day.meals) expect(m.items, m.items).not.toMatch(/poulet|bœuf|thon|saumon|colin|maquereau|poisson|dinde/i);
  });
  it('sans lactose : aucun repas ne contient de Skyr ni de Magerquark', () => {
    for (const c of CUISINES) for (const day of sampleDays('sans-lactose', c)) for (const m of day.meals) expect(m.items, m.items).not.toMatch(/skyr|magerquark/i);
  });
});
