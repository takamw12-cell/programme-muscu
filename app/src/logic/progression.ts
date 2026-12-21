import type { Exercise } from '../data/exercises';
import type { SetLog } from '../store/db';

export type Note = 'trouver' | 'garder' | 'monter' | 'baisser';
export interface Suggestion { kg: number | null; note: Note }

let needKg = false;
const valid = (s: SetLog[]) => s.filter(x => x.reps > 0 && (!needKg || x.kg > 0));
const total = (s: SetLog[]) => valid(s).reduce((a, x) => a + x.reps, 0);
const round25 = (kg: number) => Math.max(0, Math.round(kg / 2.5) * 2.5);

/** history : séances passées de cet exercice, la plus récente en dernier. */
export function suggest(ex: Exercise, history: SetLog[][]): Suggestion {
  needKg = ex.unit === 'kg';
  const h = history.map(valid).filter(s => s.length > 0);
  if (h.length === 0) return { kg: ex.unit === 'kg' ? null : 0, note: 'trouver' };
  const last = h[h.length - 1];
  const kg = Math.max(...last.map(s => s.kg));
  const allTop = last.length >= ex.sets && last.every(s => s.reps >= ex.repMax);
  if (ex.unit !== 'kg') return { kg: 0, note: allTop ? 'monter' : 'garder' };
  if (allTop) return { kg: kg + ex.incrementKg, note: 'monter' };
  if (h.length >= 3) {
    const [a, b, c] = h.slice(-3);
    const same = [a, b, c].every(s => Math.max(...s.map(x => x.kg)) === kg);
    if (same && total(b) <= total(a) && total(c) <= total(b)) return { kg: Math.max(0, Math.min(kg - 2.5, round25(kg * 0.9))), note: 'baisser' };
  }
  return { kg, note: 'garder' };
}

export const NOTE_TEXT: Record<Note, string> = {
  trouver: 'Première fois : trouve ton poids.',
  garder: 'Garde ce poids et gagne une répétition.',
  monter: 'Toutes les séries réussies : on monte.',
  baisser: 'Trois séances sans progrès : on baisse de 10 % et on remonte.',
};
