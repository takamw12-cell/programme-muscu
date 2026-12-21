import { EXERCISES, type Zone } from '../data/exercises';
import { sessionsFor, type SessionId } from '../data/sessions';
import type { Profile, WorkoutLog } from '../store/db';

export interface PlannedExercise { id: string; sets: number; swappedFrom?: string }

export function nextSession(logs: WorkoutLog[]): SessionId {
  const last = logs[logs.length - 1]?.session;
  return last === 'A' ? 'B' : last === 'B' ? 'C' : 'A';
}

const DAY = 86_400_000;

export function personalise(profile: Profile, prio: Zone[], today = new Date()): Record<SessionId, PlannedExercise[]> {
  const beginner = profile.level === 'debutant' && today.getTime() - new Date(profile.createdAt).getTime() < 28 * DAY;
  const extra: Partial<Record<Zone, number>> = {};
  const out = {} as Record<SessionId, PlannedExercise[]>;
  const { sessions: SESSIONS, key } = sessionsFor(profile);
  const light = profile.goal === 'seche' && key !== 'std'; // perte de gras : 2 séries sur les petits exercices
  for (const sid of ['A', 'B', 'C'] as SessionId[]) {
    const list: PlannedExercise[] = [];
    for (const orig of SESSIONS[sid]) {
      const ex = EXERCISES[orig];
      const pain = profile.pains.find(p => ex.painSwap?.[p]);
      let id = orig;
      if (pain) id = ex.painSwap![pain]!; else if (beginner && ex.beginnerSwap) id = ex.beginnerSwap;
      const clash = id !== orig && (SESSIONS[sid].includes(id) || list.some(l => l.id === id));
      if (clash) { if (pain) continue; id = orig; }
      list.push({ id, sets: light && EXERCISES[id].restSec < 120 ? Math.min(2, EXERCISES[id].sets) : EXERCISES[id].sets, ...(id !== orig ? { swappedFrom: orig } : {}) });
    }
    // zones prioritaires : +1 série par exercice (au plus +4 par semaine), et un rang plus tôt
    for (let i = 0; i < list.length; i++) {
      const z = EXERCISES[list[i].id].zone;
      if (!prio.includes(z)) continue;
      if ((extra[z] ?? 0) < 4) { list[i].sets += 1; extra[z] = (extra[z] ?? 0) + 1; }
      if (key === 'std' && i > 0 && !prio.includes(EXERCISES[list[i - 1].id].zone)) [list[i - 1], list[i]] = [list[i], list[i - 1]];
    }
    out[sid] = list;
  }
  return out;
}
