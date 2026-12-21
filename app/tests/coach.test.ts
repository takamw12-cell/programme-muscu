import { describe, it, expect } from 'vitest';
import { EXERCISES } from '../src/data/exercises';
import { SESSIONS_GALBE, SESSIONS_F_MUSCLE, sessionsFor } from '../src/data/sessions';
import { personalise } from '../src/logic/program';
import { advise, etaWeeks, fuel, startKg, weekStreak, weightTrend, bestGain } from '../src/logic/coach';
import { POSES } from '../src/three/poses';
import { SHAPE_H, shapeFor } from '../src/logic/shape';
import { conseilFor, morpho } from '../src/logic/morpho';
import type { Profile, WorkoutLog } from '../src/store/db';

const H: Profile = { name: 'T', sex: 'homme', age: 25, heightCm: 180, weightKg: 80, level: 'debutant', goal: 'muscle', style: 'v', pains: [], diet: 'aucune', weakZones: [], createdAt: '2026-01-01' };
const F: Profile = { ...H, sex: 'femme', weightKg: 60, heightCm: 165, goal: 'galbe' };
const NOW = new Date('2026-12-21T10:00:00'); // un lundi
const log = (date: string, kg = 40): WorkoutLog => ({ date, session: 'A', entries: { squat: [{ reps: 8, kg }, { reps: 8, kg }, { reps: 8, kg }] } });

describe('programme femme', () => {
  it('chaque exercice existe et a une démonstration', () => {
    for (const set of [SESSIONS_GALBE, SESSIONS_F_MUSCLE]) for (const ids of Object.values(set)) for (const id of ids) { expect(EXERCISES[id], id).toBeDefined(); expect(POSES[id], id).toBeDefined(); }
  });
  it('une femme reçoit le programme galbe, sauf en prise de muscle', () => {
    expect(sessionsFor(F).key).toBe('galbe'); expect(sessionsFor({ ...F, goal: 'seche' }).key).toBe('galbe');
    expect(sessionsFor({ ...F, goal: 'muscle' }).key).toBe('f-muscle'); expect(sessionsFor(H).key).toBe('std');
    expect(sessionsFor({ ...H, goal: 'galbe' }).key).toBe('galbe');
  });
  it('le galbe donne 16 à 26 séries de fessiers par semaine et au moins 6 pour le dos', () => {
    const plan = personalise({ ...F, level: 'intermediaire' }, []);
    const w: Record<string, number> = {};
    for (const l of Object.values(plan)) for (const e of l) for (const m of EXERCISES[e.id].primary) w[m] = (w[m] ?? 0) + e.sets;
    expect(w.fessiers).toBeGreaterThanOrEqual(16); expect(w.fessiers).toBeLessThanOrEqual(26);
    expect(w.dos).toBeGreaterThanOrEqual(6); expect(w.epaules).toBeGreaterThanOrEqual(6);
  });
  it('en perte de gras, les petits exercices passent à 2 séries', () => {
    const plan = personalise({ ...F, goal: 'seche', level: 'intermediaire' }, []);
    for (const l of Object.values(plan)) for (const e of l) if (EXERCISES[e.id].restSec < 120) expect(e.sets, e.id).toBeLessThanOrEqual(2);
  });
  it('aucune séance ne répète un exercice, même avec une douleur', () => {
    for (const pains of [[], ['genou'], ['dos'], ['epaule']] as Profile['pains'][]) for (const lvl of ['debutant', 'intermediaire'] as const) {
      const plan = personalise({ ...F, pains, level: lvl }, []);
      for (const l of Object.values(plan)) { expect(new Set(l.map(e => e.id)).size).toBe(l.length); expect(l.length).toBeGreaterThanOrEqual(5); }
    }
  });
});

describe('silhouette en 3D', () => {
  it('une personne lourde est plus large qu\'une personne mince, et reste dans des bornes sûres', () => {
    const lourd = shapeFor({ sex: 'homme', heightCm: 175, weightKg: 110 }), mince = shapeFor({ sex: 'homme', heightCm: 185, weightKg: 62 });
    expect(lourd.waistX).toBeGreaterThan(mince.waistX); expect(lourd.thigh).toBeGreaterThan(mince.thigh);
    for (const s of [lourd, mince, shapeFor({ sex: 'femme', heightCm: 150, weightKg: 140 }), shapeFor({ sex: 'homme', heightCm: 200, weightKg: 45 })]) for (const [k, v] of Object.entries(s)) if (k !== 'top') { expect(v).toBeGreaterThan(0.7); expect(v).toBeLessThan(2); }
  });
  it('la photo élargit ou resserre les épaules ; le profil femme charge le corps de femme', () => {
    const p = { sex: 'homme' as const, heightCm: 180, weightKg: 78 }, m = (r: number) => ({ shoulderHipRatio: r, shoulderTiltDeg: 0, hipTiltDeg: 0 });
    expect(shapeFor(p, m(1.9)).chestX).toBeGreaterThan(shapeFor(p, m(1.4)).chestX);
    expect(shapeFor(p, m(99)).chestX).toBeLessThan(1.45);
    expect(shapeFor({ sex: 'femme', heightCm: 165, weightKg: 60 }).top).toBe(1); expect(shapeFor(p).top).toBe(0);
    expect(shapeFor()).toEqual(SHAPE_H);
  });
});

describe('conseils selon la morphologie', () => {
  const M = (o: object) => ({ shoulderHipRatio: 1.65, shoulderTiltDeg: 0, hipTiltDeg: 0, ...o });
  it('cuisses longues : presse idéale, squat à adapter', () => {
    const mo = morpho(H, M({ femurTorso: 0.98 }));
    expect(mo.traits.map(t => t.label)).toContain('Cuisses longues');
    expect(conseilFor(mo, 'presse')!.kind).toBe('ideal'); expect(conseilFor(mo, 'squat')!.kind).toBe('adapter');
  });
  it('bras longs : haltères conseillés ; bras courts : développé couché idéal', () => {
    expect(conseilFor(morpho(H, M({ armTorso: 1.3 })), 'developpe-couche')!.kind).toBe('adapter');
    expect(conseilFor(morpho(H, M({ armTorso: 1.0 })), 'developpe-couche')!.kind).toBe('ideal');
  });
  it('sans photo : pas de proportion inventée, mais le but donne des conseils', () => {
    const mo = morpho(F); expect(mo.fromPhoto).toBe(false); expect(mo.traits.every(t => t.id === 'corpulence')).toBe(true);
    expect(conseilFor(mo, 'hip-thrust')!.kind).toBe('ideal');
  });
  it('chaque conseil vise un exercice qui existe, une seule fois', () => {
    for (const mo of [morpho(H, M({ femurTorso: 0.98, armTorso: 1.3 })), morpho({ ...H, weightKg: 110 }, M({ femurTorso: 0.7, armTorso: 1.0, shoulderHipRatio: 1.4 })), morpho(F, M({}))]) {
      for (const c of mo.conseils) expect(EXERCISES[c.ex], c.ex).toBeDefined();
      expect(new Set(mo.conseils.map(c => c.ex)).size).toBe(mo.conseils.length);
    }
  });
});

describe('conseiller', () => {
  it('poids de départ prudent, arrondi à 2,5 kg', () => {
    expect(startKg(EXERCISES['squat'], H)).toBe(45); expect(startKg(EXERCISES['squat'], F)).toBe(17.5);
    expect(startKg(EXERCISES['developpe-couche'], F)).toBe(12.5); expect(startKg(EXERCISES['planche'], H)).toBeNull(); expect(startKg(EXERCISES['curl-biceps'], H)).toBe(7.5);
    for (const e of Object.values(EXERCISES)) if (e.unit === 'kg' && e.id !== 'tractions-assistees') expect(startKg(e, F), e.id).toBeGreaterThan(0);
  });
  it('pente du poids : il faut 2 pesées séparées de 6 jours', () => {
    expect(weightTrend([{ date: '2026-12-20', kg: 80 }], NOW)).toBeNull();
    expect(weightTrend([{ date: '2026-12-19', kg: 80 }, { date: '2026-12-21', kg: 80.5 }], NOW)).toBeNull();
    expect(weightTrend([{ date: '2026-12-07', kg: 80 }, { date: '2026-12-14', kg: 80.3 }, { date: '2026-12-21', kg: 80.6 }], NOW)).toBeCloseTo(0.3, 2);
  });
  it('prise de muscle : poids stable → +150 kcal ; trop rapide → −150 kcal ; bon rythme → rien', () => {
    const w = (d: number) => [{ date: '2026-12-07', kg: 80 }, { date: '2026-12-21', kg: 80 + d }];
    expect(fuel(H, w(0), NOW).delta).toBe(150); expect(fuel(H, w(1.2), NOW).delta).toBe(-150); expect(fuel(H, w(0.6), NOW).delta).toBe(0);
    expect(fuel(H, [], NOW).status).toBe('inconnu');
  });
  it('perte de gras : trop rapide → +150 kcal ; pas assez → −150 kcal', () => {
    const S = { ...H, goal: 'seche' as const }, w = (d: number) => [{ date: '2026-12-07', kg: 80 }, { date: '2026-12-21', kg: 80 + d }];
    expect(fuel(S, w(-2.4), NOW).delta).toBe(150); expect(fuel(S, w(0), NOW).delta).toBe(-150); expect(fuel(S, w(-1.1), NOW).delta).toBe(0);
  });
  it('délai : 80 → 84 kg en prise de muscle = 14 semaines ; but inverse = pas de délai', () => {
    expect(etaWeeks({ ...H, targetKg: 84 }, [])).toBe(14); expect(etaWeeks({ ...H, targetKg: 75 }, [])).toBeNull(); expect(etaWeeks(H, [])).toBeNull();
    expect(etaWeeks({ ...H, goal: 'seche', targetKg: 74 }, [])).toBe(10);
  });
  it('semaines complètes d\'affilée', () => {
    const logs = ['2026-12-07', '2026-12-09', '2026-12-11', '2026-12-14', '2026-12-16', '2026-12-18'].map(d => log(d));
    expect(weekStreak(logs, NOW)).toBe(2); expect(weekStreak(logs.slice(0, 5), NOW)).toBe(0); expect(weekStreak([], NOW)).toBe(0);
  });
  it('meilleur progrès', () => {
    expect(bestGain([log('2026-12-01', 40), log('2026-12-15', 47.5)], NOW)).toMatchObject({ id: 'squat', kg: 7.5 });
    expect(bestGain([log('2026-12-01', 40)], NOW)).toBeNull();
  });
  it('conseils : première séance, pesée demandée, protéines à 1,6 g/kg', () => {
    const a = advise(H, [], [], NOW);
    expect(a[0].title).toBe('Ta première séance'); expect(a.some(x => x.kind === 'pesee')).toBe(true);
    expect(a.find(x => x.kind === 'proteines')!.title).toContain('128 g');
  });
  it('conseils : repos le lendemain, alerte après 5 jours', () => {
    expect(advise(H, [log('2026-12-20')], [], NOW)[0].kind).toBe('repos');
    expect(advise(H, [log('2026-12-14')], [], NOW)[0].tone).toBe('alerte');
    expect(advise(H, [log('2026-12-21T08:00:00')], [], NOW)[0].title).toBe('Séance faite');
  });
});
