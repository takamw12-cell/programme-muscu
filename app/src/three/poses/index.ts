import type { PoseDef } from './types';
export type { PoseDef };
/** Chaque fichier de ce dossier exporte `id` et `pose`. */
const mods = import.meta.glob<{ id?: string; pose?: PoseDef }>('./*.ts', { eager: true });
export const POSES: Record<string, PoseDef> = {};
for (const m of Object.values(mods)) if (m.id && m.pose) POSES[m.id] = m.pose;
