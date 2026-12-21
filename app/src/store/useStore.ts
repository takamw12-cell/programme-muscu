import { useCallback, useEffect, useState } from 'react';
import { db, type BodyRecord, type Profile, type WeighIn, type WorkoutLog } from './db';

export interface Store { loaded: boolean; profile?: Profile; logs: WorkoutLog[]; body: BodyRecord[]; weights: WeighIn[]; reload(): Promise<void> }

export function useStore(): Store {
  const [s, set] = useState<Omit<Store, 'reload'>>({ loaded: false, logs: [], body: [], weights: [] });
  const reload = useCallback(async () => {
    try { set({ loaded: true, profile: await db.getProfile(), logs: await db.getLogs(), body: await db.getBody(), weights: await db.getWeights() }); }
    catch { set({ loaded: true, logs: [], body: [], weights: [] }); }
  }, []);
  useEffect(() => { reload(); }, [reload]);
  return { ...s, reload };
}
