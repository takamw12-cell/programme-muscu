import { db } from './store/db';
/** Développement seulement : ?seed=1 crée un profil et deux séances pour les captures. */
export async function seed() {
  await db.wipe();
  await db.saveProfile({ name: 'Essai', sex: 'homme', age: 25, heightCm: 180, weightKg: 80, level: 'intermediaire', goal: 'muscle', style: 'v', pains: [], diet: 'aucune', weakZones: ['mollets'], createdAt: '2026-10-01' });
  await db.addLog({ date: '2026-12-14T18:00:00Z', session: 'A', entries: { squat: [{ kg: 40, reps: 10 }, { kg: 40, reps: 10 }, { kg: 40, reps: 10 }], 'developpe-couche': [{ kg: 50, reps: 9 }, { kg: 50, reps: 8 }, { kg: 50, reps: 8 }] } });
  await db.addLog({ date: '2026-12-18T18:00:00Z', session: 'C', entries: { presse: [{ kg: 100, reps: 12 }, { kg: 100, reps: 12 }, { kg: 100, reps: 12 }] } });
}
