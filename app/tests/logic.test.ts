import { describe, it, expect } from 'vitest';
import { EXERCISES } from '../src/data/exercises';
import { suggest } from '../src/logic/progression';
import { targets } from '../src/logic/nutrition';
import { nextSession, personalise } from '../src/logic/program';
import { measure, type Pt } from '../src/body/measure';
import { priorities, postureNotes } from '../src/logic/priorities';
import type { Profile } from '../src/store/db';

const sq = EXERCISES['squat'], dc = EXERCISES['developpe-couche'];
const s = (kg: number, ...reps: number[]) => reps.map(r => ({ kg, reps: r }));
const P: Profile = { name: 'T', sex: 'homme', age: 25, heightCm: 180, weightKg: 80, level: 'intermediaire', goal: 'muscle', style: 'v', pains: [], diet: 'aucune', weakZones: [], createdAt: '2026-01-01' };

describe('progression', () => {
  it('sans historique : trouver son poids', () => expect(suggest(sq, [])).toEqual({ kg: null, note: 'trouver' }));
  it('toutes les séries en haut : on monte', () => {
    expect(suggest(sq, [s(40, 10, 10, 10)])).toEqual({ kg: 45, note: 'monter' });
    expect(suggest(dc, [s(50, 10, 10, 10)])).toEqual({ kg: 52.5, note: 'monter' });
  });
  it('une série sous le haut : on garde', () => expect(suggest(sq, [s(40, 10, 10, 9)])).toEqual({ kg: 40, note: 'garder' }));
  it('moins de séries que prévu : on garde', () => expect(suggest(sq, [s(40, 10, 10)])).toEqual({ kg: 40, note: 'garder' }));
  it('3 séances sans progrès : −10 % arrondi à 2,5', () =>
    expect(suggest(sq, [s(60, 8, 7, 6), s(60, 8, 7, 6), s(60, 7, 7, 6)])).toEqual({ kg: 55, note: 'baisser' }));
  it('3 séances avec progrès : on garde', () =>
    expect(suggest(sq, [s(60, 8, 7, 6), s(60, 8, 8, 6), s(60, 9, 8, 6)])).toEqual({ kg: 60, note: 'garder' }));
  it('séries vides ignorées, séance vide ignorée', () => {
    expect(suggest(sq, [s(40, 10, 10, 10), s(45, 0, 0, 0)])).toEqual({ kg: 45, note: 'monter' });
    expect(suggest(sq, [[]])).toEqual({ kg: null, note: 'trouver' });
    expect(suggest(sq, [s(40, 0, 30, 10)]).note).toBe('garder');
  });
  it('série cochée à 0 kg : ignorée, on cherche encore son poids', () => {
    expect(suggest(sq, [s(0, 8, 8, 8)])).toEqual({ kg: null, note: 'trouver' });
    expect(suggest(sq, [s(40, 10, 10, 9), s(0, 10, 10, 10)])).toEqual({ kg: 40, note: 'garder' });
  });
  it('petits poids : la baisse change vraiment le poids', () => {
    const dc2 = EXERCISES['elevations-laterales'];
    expect(suggest(dc2, [s(10, 12, 12, 12), s(10, 12, 12, 12), s(10, 12, 12, 12)])).toEqual({ kg: 7.5, note: 'baisser' });
  });
  it('tractions assistées : pas de calcul de kilos', () => expect(EXERCISES['tractions-assistees'].unit).toBe('reps'));
  it('exercice au temps : pas de poids', () => expect(suggest(EXERCISES['planche'], [s(0, 60, 60, 60)])).toEqual({ kg: 0, note: 'monter' }));
});

describe('nutrition', () => {
  it('homme 80 kg 180 cm 25 ans', () => {
    const t = targets(P);
    expect(Math.abs(t.kcal - 3133)).toBeLessThanOrEqual(5);
    expect(t.proteinG).toEqual([128, 160]);
    expect(Math.abs(targets({ ...P, goal: 'seche' }).kcal - 2294)).toBeLessThanOrEqual(5);
  });
});

describe('programme personnel', () => {
  it('A puis B puis C en boucle', () => {
    expect(nextSession([])).toBe('A');
    const l = (x: 'A' | 'B' | 'C') => ({ date: '', session: x, entries: {} });
    expect(nextSession([l('A')])).toBe('B'); expect(nextSession([l('A'), l('B')])).toBe('C'); expect(nextSession([l('C')])).toBe('A');
  });
  it('sans réglage : le programme de base', () => {
    const p = personalise(P, []);
    expect(p.A.map(x => x.id)).toEqual(['squat', 'developpe-couche', 'tirage-vertical', 'developpe-epaules', 'leg-curl', 'curl-biceps', 'planche']);
    expect(p.A[0].sets).toBe(3);
  });
  it('débutant, 4 premières semaines : machines', () => {
    const d = { ...P, level: 'debutant' as const, createdAt: '2026-12-01' };
    expect(personalise(d, [], new Date('2026-12-10')).A[0]).toMatchObject({ id: 'presse', swappedFrom: 'squat' });
    expect(personalise(d, [], new Date('2027-02-01')).A[0].id).toBe('squat');
  });
  it('douleur au genou : squat remplacé', () => expect(personalise({ ...P, pains: ['genou'] }, []).A[0].id).toBe('hip-thrust'));
  it('zone prioritaire : plus de séries, au plus +4 par semaine, et plus tôt', () => {
    const p = personalise(P, ['epaules']);
    const all = [...p.A, ...p.B, ...p.C].filter(x => EXERCISES[x.id].zone === 'epaules');
    const base = all.reduce((a, x) => a + EXERCISES[x.id].sets, 0);
    const got = all.reduce((a, x) => a + x.sets, 0);
    expect(got - base).toBeGreaterThanOrEqual(1); expect(got - base).toBeLessThanOrEqual(4);
    expect(p.A.findIndex(x => x.id === 'developpe-epaules')).toBe(2);
  });
});

describe('mon corps', () => {
  const pts = (over: Record<number, Partial<Pt>> = {}): Pt[] => {
    const a: Pt[] = Array.from({ length: 33 }, () => ({ x: 500, y: 500, visibility: 0.9 }));
    Object.assign(a[11], { x: 600, y: 300 }); Object.assign(a[12], { x: 400, y: 300 });
    Object.assign(a[23], { x: 560, y: 600 }); Object.assign(a[24], { x: 440, y: 600 });
    Object.assign(a[27], { x: 560, y: 950 }); Object.assign(a[28], { x: 440, y: 950 });
    for (const [i, o] of Object.entries(over)) Object.assign(a[+i], o);
    return a;
  };
  it('mesures de face', () => expect(measure(pts())).toMatchObject({ shoulderHipRatio: 1.67, shoulderTiltDeg: 0, hipTiltDeg: 0 }));
  it('épaule plus haute', () => { const m = measure(pts({ 11: { y: 280 } })) as any; expect(m.shoulderTiltDeg).toBeGreaterThan(3); expect(postureNotes(m).join(' ')).toMatch(/pas un avis médical/); });
  it('personne absente ou coupée', () => {
    expect(measure(undefined)).toEqual({ error: 'personne' }); expect(measure([])).toEqual({ error: 'personne' });
    expect(measure(pts({ 27: { visibility: 0.2 } }))).toEqual({ error: 'coupe' });
  });
  it('tête en avant de profil', () => {
    const side = pts({ 7: { x: 660, y: 200 }, 8: { x: 660, y: 200, visibility: 0.1 } });
    expect((measure(pts(), side) as any).headForwardDeg).toBeGreaterThan(15);
  });
  it('priorités : zones faibles d\'abord, 3 au plus, sans doublon', () => {
    expect(priorities(P).map(x => x.zone)).toEqual(['epaules', 'dos']);
    expect(priorities({ ...P, weakZones: ['mollets', 'dos'] }).map(x => x.zone)).toEqual(['mollets', 'dos', 'epaules']);
    expect(priorities({ ...P, style: 'sec' }).map(x => x.zone)).toEqual(['abdos', 'jambes']);
    expect(postureNotes({ shoulderHipRatio: 1.5, shoulderTiltDeg: 1, hipTiltDeg: 1 })).toEqual([]);
  });
});
