import { createContext, useContext } from 'react';
import { BODY } from './data/bodymap';
import { EXERCISES, type MuscleId, type Zone } from './data/exercises';

/** Le sexe du profil, pour dessiner le bon corps partout. */
export const SexContext = createContext<'homme' | 'femme'>('homme');

type Mark = MuscleId | 'genou';
export const SLUGS: Record<Mark, string[]> = {
  quadriceps: ['quadriceps'], fessiers: ['gluteal'], ischios: ['hamstring'], mollets: ['calves'], pectoraux: ['chest'], dos: ['upper-back', 'trapezius'],
  epaules: ['deltoids'], biceps: ['biceps'], triceps: ['triceps'], abdos: ['abs', 'obliques'], lombaires: ['lower-back'], genou: ['knees'],
};
export const ZONE_MUSCLES: Record<Zone, MuscleId[]> = { jambes: ['quadriceps', 'ischios'], fessiers: ['fessiers'], pectoraux: ['pectoraux'], dos: ['dos', 'lombaires'], epaules: ['epaules'], bras: ['biceps', 'triceps'], abdos: ['abdos'], mollets: ['mollets'] };
const VIEW = { hf: '0 0 724 1448', hb: '724 0 724 1448', ff: '-50 -40 734 1538', fb: '756 0 774 1448' };
const SKIP = new Set(['hair']);

/** Muscles d'une liste d'exercices : principaux = ceux qui reçoivent le plus de séries. */
export function musclesOf(list: { id: string; sets: number }[]): { primary: MuscleId[]; secondary: MuscleId[] } {
  const w = new Map<MuscleId, number>();
  for (const e of list) for (const m of EXERCISES[e.id]?.primary ?? []) w.set(m, (w.get(m) ?? 0) + e.sets);
  const top = Math.max(0, ...w.values());
  const primary = [...w].sort((a, b) => b[1] - a[1]).filter(([, n]) => n >= top * 0.75).slice(0, 3).map(([m]) => m);
  return { primary, secondary: [...w].sort((a, b) => b[1] - a[1]).map(([m]) => m).filter(m => !primary.includes(m)).slice(0, 2) };
}

export function MuscleMap({ primary = [], secondary = [], side = 'both', sex, label, className }: { primary?: Mark[]; secondary?: Mark[]; side?: 'both' | 'front' | 'back'; sex?: 'homme' | 'femme'; label?: string; className?: string }) {
  const ctx = useContext(SexContext), g = (sex ?? ctx) === 'femme' ? 'f' : 'h';
  const red = new Set(primary.flatMap(m => SLUGS[m])), orange = new Set(secondary.flatMap(m => SLUGS[m]));
  const sides = side === 'both' ? ['f', 'b'] : [side === 'front' ? 'f' : 'b'];
  return (
    <span className={'mmap' + (className ? ' ' + className : '')} role="img" aria-label={label ?? 'Carte des muscles'}>
      {sides.map(s => { const k = (g + s) as keyof typeof BODY, b = BODY[k]; return (
        <svg key={k} viewBox={VIEW[k]} aria-hidden>
          {b.o.map((d, i) => <path key={i} d={d} className="mm-out" />)}
          {Object.entries(b.p).flatMap(([slug, ds]) => ds.map((d, i) => <path key={slug + i} d={d} className={SKIP.has(slug) ? 'mm-hair' : red.has(slug) ? 'mm-p' : orange.has(slug) ? 'mm-s' : 'mm-b'} />))}
        </svg>); })}
    </span>
  );
}
