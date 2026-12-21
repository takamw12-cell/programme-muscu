import 'fake-indexeddb/auto';
import { describe, it, expect, beforeEach } from 'vitest';
import { EXERCISES, type Zone } from '../src/data/exercises';
import { SESSIONS } from '../src/data/sessions';
import { db, type Profile } from '../src/store/db';

describe('programme', () => {
  it('chaque exercice de séance existe', () => {
    for (const ids of Object.values(SESSIONS)) for (const id of ids) expect(EXERCISES[id], id).toBeDefined();
  });
  it('A et B ont 7 exercices, C en a 8 (curl et triceps séparés)', () => {
    expect(SESSIONS.A).toHaveLength(7); expect(SESSIONS.B).toHaveLength(7); expect(SESSIONS.C).toHaveLength(8);
  });
  it('fourchettes cohérentes', () => {
    for (const e of Object.values(EXERCISES)) { expect(e.repMin, e.id).toBeLessThan(e.repMax); expect(e.steps.length).toBeGreaterThanOrEqual(3); expect(e.mistakes.length).toBeGreaterThanOrEqual(2); }
  });
  it('remplacements vers des exercices connus', () => {
    for (const e of Object.values(EXERCISES)) {
      if (e.beginnerSwap) expect(EXERCISES[e.beginnerSwap], e.id).toBeDefined();
      for (const s of Object.values(e.painSwap ?? {})) expect(EXERCISES[s!], e.id).toBeDefined();
    }
  });
  it('chaque zone reçoit entre 3 et 14 séries par semaine', () => {
    const w: Partial<Record<Zone, number>> = {};
    for (const ids of Object.values(SESSIONS)) for (const id of ids) w[EXERCISES[id].zone] = (w[EXERCISES[id].zone] ?? 0) + EXERCISES[id].sets;
    for (const z of ['jambes', 'fessiers', 'pectoraux', 'dos', 'epaules', 'bras', 'abdos', 'mollets'] as Zone[]) {
      expect(w[z], z).toBeGreaterThanOrEqual(3); expect(w[z], z).toBeLessThanOrEqual(14);
    }
  });
});

describe('sauvegarde', () => {
  const p: Profile = { name: 'Test', sex: 'homme', age: 25, heightCm: 180, weightKg: 80, level: 'debutant', goal: 'muscle', style: 'v', pains: [], diet: 'aucune', weakZones: [], createdAt: '2026-12-21' };
  beforeEach(() => db.wipe());
  it('export puis import rend les mêmes données', async () => {
    await db.saveProfile(p);
    await db.addLog({ date: '2026-12-21', session: 'A', entries: { squat: [{ reps: 10, kg: 40 }] } });
    const json = await db.exportAll();
    await db.wipe();
    expect(await db.getLogs()).toEqual([]);
    await db.importAll(json);
    expect(await db.getProfile()).toEqual(p);
    expect((await db.getLogs())[0].entries.squat[0]).toEqual({ reps: 10, kg: 40 });
  });
  it('un fichier invalide est rejeté sans rien effacer', async () => {
    await db.saveProfile(p);
    await expect(db.importAll('pas du json')).rejects.toThrow();
    await expect(db.importAll('{"autre":1}')).rejects.toThrow();
    await expect(db.importAll(JSON.stringify({ app: 'programme-sport', logs: [{ session: 'A' }], profile: p }))).rejects.toThrow();
    await expect(db.importAll(JSON.stringify({ app: 'programme-sport', logs: [], profile: { name: 'x' } }))).rejects.toThrow();
    expect(await db.getProfile()).toEqual(p);
  });
});
