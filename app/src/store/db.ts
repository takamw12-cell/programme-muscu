import { get, set, del, keys } from 'idb-keyval';
import type { Pain, Zone } from '../data/exercises';
import type { SessionId } from '../data/sessions';

export interface Profile {
  name: string; sex: 'homme' | 'femme'; age: number; heightCm: number; weightKg: number;
  level: 'debutant' | 'intermediaire'; goal: 'muscle' | 'seche' | 'forme' | 'galbe'; style: 'v' | 'massif' | 'sec';
  pains: Pain[]; diet: 'aucune' | 'halal' | 'vegetarien' | 'sans-lactose'; weakZones: Zone[]; createdAt: string;
  /** cuisine des repas proposés ; absent = 'mixte' */
  cuisine?: 'afrique' | 'europe' | 'mixte';
  /** poids visé, en kg (facultatif) */
  targetKg?: number;
}
export interface WeighIn { date: string; kg: number }
export interface SetLog { reps: number; kg: number }
export interface WorkoutLog { date: string; session: SessionId; entries: Record<string, SetLog[]> }
export interface Draft { session: SessionId; sets: Record<string, (SetLog & { done: boolean })[]> }
export interface Measures { shoulderHipRatio: number; shoulderTiltDeg: number; hipTiltDeg: number; headForwardDeg?: number;
  /** proportions lues sur la photo de face : cuisse / buste, bras / buste, tibia / cuisse */
  femurTorso?: number; armTorso?: number; tibiaFemur?: number }
export interface BodyRecord { date: string; measures: Measures; front?: Blob; side?: Blob }

/** Plusieurs personnes sur un même téléphone : chaque compte garde ses données sous son propre préfixe. Le premier compte n'a pas de préfixe. */
const LS = typeof localStorage === 'undefined' ? null : localStorage;
export interface Account { id: string; name: string }
export const accounts = {
  current: (): string => LS?.getItem('ps-who') ?? '',
  list(): Account[] { try { const l = JSON.parse(LS?.getItem('ps-accounts') ?? '[]'); return Array.isArray(l) && l.length ? l : [{ id: '', name: 'Moi' }]; } catch { return [{ id: '', name: 'Moi' }]; } },
  save(l: Account[]) { LS?.setItem('ps-accounts', JSON.stringify(l)); },
  rename(name: string) { const l = accounts.list(), me = l.find(a => a.id === accounts.current()); if (me) me.name = name; else l.push({ id: accounts.current(), name }); accounts.save(l); },
  add(): string { const id = 'u' + Date.now().toString(36); accounts.save([...accounts.list(), { id, name: 'Nouveau compte' }]); LS?.setItem('ps-who', id); return id; },
  switchTo(id: string) { LS?.setItem('ps-who', id); },
  remove(id: string) { accounts.save(accounts.list().filter(a => a.id !== id)); if (accounts.current() === id) LS?.setItem('ps-who', accounts.list()[0]?.id ?? ''); },
};
const pre = () => (accounts.current() ? accounts.current() + ':' : '');
const K = { get profile() { return pre() + 'profile'; }, get logs() { return pre() + 'logs'; }, get body() { return pre() + 'body'; }, get draft() { return pre() + 'draft'; }, get weights() { return pre() + 'weights'; } };

export const db = {
  getProfile: () => get<Profile>(K.profile),
  saveProfile: (p: Profile) => { accounts.rename(p.name); return set(K.profile, p); },
  getLogs: async () => (await get<WorkoutLog[]>(K.logs)) ?? [],
  addLog: async (l: WorkoutLog) => set(K.logs, [...((await get<WorkoutLog[]>(K.logs)) ?? []), l]),
  getBody: async () => (await get<BodyRecord[]>(K.body)) ?? [],
  addBody: async (b: BodyRecord) => set(K.body, [...((await get<BodyRecord[]>(K.body)) ?? []), b]),
  clearPhotos: async () => set(K.body, ((await get<BodyRecord[]>(K.body)) ?? []).map(({ date, measures }) => ({ date, measures }))),
  getWeights: async () => (await get<WeighIn[]>(K.weights)) ?? [],
  addWeight: async (w: WeighIn) => set(K.weights, [...((await get<WeighIn[]>(K.weights)) ?? []).filter(x => x.date.slice(0, 10) !== w.date.slice(0, 10)), w]),
  getDraft: () => get<Draft>(K.draft),
  saveDraft: (d: Draft | undefined) => (d ? set(K.draft, d) : del(K.draft)),

  /** Sauvegarde sans les photos : profil, séances, mesures. */
  async exportAll(): Promise<string> {
    const body = (await db.getBody()).map(({ date, measures }) => ({ date, measures }));
    return JSON.stringify({ app: 'programme-sport', version: 1, profile: await db.getProfile(), logs: await db.getLogs(), body, weights: await db.getWeights() });
  },
  /** Rejette un fichier invalide sans toucher aux données présentes. */
  async importAll(json: string): Promise<void> {
    let d: any;
    try { d = JSON.parse(json); } catch { throw new Error('Ce fichier n\'est pas une sauvegarde valide.'); }
    const okLog = (l: any) => l && ['A', 'B', 'C'].includes(l.session) && l.entries && typeof l.entries === 'object' && Object.values(l.entries).every(Array.isArray);
    const okProfile = (p: any) => p && typeof p.name === 'string' && typeof p.weightKg === 'number' && typeof p.heightCm === 'number' && Array.isArray(p.pains) && Array.isArray(p.weakZones) && typeof p.createdAt === 'string';
    if (!d || d.app !== 'programme-sport' || !Array.isArray(d.logs) || !d.logs.every(okLog) || (d.profile && !okProfile(d.profile))) throw new Error('Ce fichier n\'est pas une sauvegarde valide.');
    if (d.profile) await set(K.profile, d.profile);
    await set(K.logs, d.logs);
    await set(K.body, Array.isArray(d.body) ? d.body : []);
    await set(K.weights, Array.isArray(d.weights) ? d.weights.filter((w: any) => w && typeof w.kg === 'number' && typeof w.date === 'string') : []);
  },
  /** Efface le compte ouvert, et lui seul. */
  async wipe() { const p = pre(); for (const k of await keys()) { const n = String(k); if (p ? n.startsWith(p) : !n.includes(':')) await del(k); } },
};
