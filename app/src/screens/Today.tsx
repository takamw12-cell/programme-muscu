import { SexContext } from '../MuscleMap';
import { useContext } from 'react';
import { advise, startKg, toFailure, PER_HAND } from '../logic/coach';
import { AdviceCard } from './Coach';
import type { Measures, Profile, WeighIn } from '../store/db';
import { conseilFor, morpho } from '../logic/morpho';
import { useEffect, useMemo, useRef, useState } from 'react';
import { EXERCISES } from '../data/exercises';
import { CARDIO, MOBILITY, type SessionId } from '../data/sessions';
import { MuscleMap, musclesOf } from '../MuscleMap';
import { suggest, NOTE_TEXT } from '../logic/progression';
import type { PlannedExercise } from '../logic/program';
import { db, type SetLog, type WorkoutLog } from '../store/db';

const MONTH = 30 * 86_400_000;

const fmt = (s: number) => Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
const kgTxt = (kg: number) => String(kg).replace('.', ',');

let audio: AudioContext | undefined;
/** À appeler pendant un geste de l'utilisateur : sans cela, l'iPhone garde le son coupé. */
function unlockAudio() {
  try { audio ??= new (window.AudioContext || (window as any).webkitAudioContext)(); audio.resume?.(); } catch { /* pas de son */ }
}
function beep() {
  try {
    const A = audio; if (!A) throw 0;
    [0, 0.25, 0.5].forEach(d => { const o = A.createOscillator(), g = A.createGain(); o.frequency.value = 880; o.connect(g); g.connect(A.destination); g.gain.setValueAtTime(0.25, A.currentTime + d); g.gain.exponentialRampToValueAtTime(0.001, A.currentTime + d + 0.18); o.start(A.currentTime + d); o.stop(A.currentTime + d + 0.2); });
  } catch { /* pas de son */ }
  navigator.vibrate?.([200, 100, 200, 100, 200]);
}

function Stepper({ value, step, min, max, unit, onChange }: { value: number; step: number; min: number; max: number; unit: string; onChange(v: number): void }) {
  const clamp = (v: number) => Math.min(max, Math.max(min, Math.round(v * 100) / 100));
  return (
    <div className="stepper">
      <button type="button" aria-label="moins" onClick={() => onChange(clamp(value - step))}>−</button>
      <span><b>{kgTxt(value)}</b> {unit}</span>
      <button type="button" aria-label="plus" onClick={() => onChange(clamp(value + step))}>+</button>
    </div>
  );
}

export function Today({ session, plan, allPlan, titles, profile, weights, measures, onCoach, logs, onOpen, onFinished, onSeeProgramme }: { measures?: Measures; session: SessionId; plan: PlannedExercise[]; allPlan: Record<SessionId, PlannedExercise[]>; titles: Record<SessionId, string>; profile: Profile; weights: WeighIn[]; onCoach(): void; logs: WorkoutLog[]; onOpen(id: string): void; onFinished(): void; onSeeProgramme(): void }) {
  const history = useMemo(() => {
    const h: Record<string, SetLog[][]> = {};
    for (const l of logs) for (const [id, sets] of Object.entries(l.entries)) (h[id] ??= []).push(sets);
    return h;
  }, [logs]);
  const profileSex = useContext(SexContext);
  const mo = useMemo(() => morpho(profile, measures), [profile, measures]);
  const sugg = useMemo(() => Object.fromEntries(plan.map(p => [p.id, suggest(EXERCISES[p.id], history[p.id] ?? [])])), [plan, history]);
  const fresh = (): Record<string, (SetLog & { done: boolean })[]> => Object.fromEntries(plan.map(p => {
    const ex = EXERCISES[p.id], last = history[p.id]?.at(-1);
    return [p.id, Array.from({ length: p.sets }, (_, i) => ({ kg: ex.unit === 'kg' ? sugg[p.id].kg ?? startKg(ex, profile) ?? 0 : 0, reps: last?.[i]?.reps && sugg[p.id].note !== 'monter' ? Math.min(ex.repMax, last[i].reps + (i === 0 ? 1 : 0)) : ex.repMin, done: false }))];
  }));
  const [sets, setSets] = useState(fresh);
  const [started, setStarted] = useState(false), [open, setOpen] = useState(plan[0]?.id ?? ''), [rest, setRest] = useState(0), [restTotal, setRestTotal] = useState(1), [saved, setSaved] = useState(false);
  const timer = useRef<number | undefined>(undefined), wake = useRef<any>(null), saving = useRef(false);

  // brouillon : une séance en cours survit à la fermeture de l'application
  useEffect(() => { db.getDraft().then(d => { if (d && d.session === session && d.sets) { setSets(s => { const n = { ...s }; for (const [id, arr] of Object.entries(d.sets)) if (n[id]) n[id] = n[id].map((x, i) => arr[i] ?? x); return n; }); setStarted(true); } }).catch(() => {}); }, [session]);
  const toEntries = (s: typeof sets) => Object.fromEntries(Object.entries(s).map(([id, arr]) => [id, arr.map(x => ({ kg: x.kg, reps: x.done ? x.reps : 0 }))]));
  useEffect(() => { if (started && !saved) db.saveDraft({ session, sets }).catch(() => {}); }, [sets, started, saved, session]);

  useEffect(() => {
    if (!started || saved) return;
    const lock = () => { if (!document.hidden) (navigator as any).wakeLock?.request('screen').then((w: any) => { wake.current = w; }).catch(() => {}); };
    lock(); document.addEventListener('visibilitychange', lock);
    return () => { document.removeEventListener('visibilitychange', lock); wake.current?.release?.().catch(() => {}); wake.current = null; };
  }, [started, saved]);
  useEffect(() => () => clearInterval(timer.current), []);

  function startRest(sec: number) {
    clearInterval(timer.current); const end = Date.now() + sec * 1000; setRest(sec); setRestTotal(sec);
    timer.current = window.setInterval(() => { const left = Math.max(0, Math.round((end - Date.now()) / 1000)); setRest(left); if (left <= 0) { clearInterval(timer.current); beep(); } }, 250);
  }
  const stopRest = () => { clearInterval(timer.current); setRest(0); };
  const edit = (id: string, i: number, patch: Partial<SetLog & { done: boolean }>) => { setStarted(true); setSets(s => ({ ...s, [id]: s[id].map((x, k) => (k === i ? { ...x, ...patch } : k > i && patch.kg !== undefined && !x.done ? { ...x, kg: patch.kg } : x)) })); };
  function check(id: string, i: number) {
    unlockAudio(); const was = sets[id][i].done; edit(id, i, { done: !was });
    if (!was) { const last = i === sets[id].length - 1; startRest(EXERCISES[id].restSec); if (last) { const next = plan[plan.findIndex(p => p.id === id) + 1]; if (next) setOpen(next.id); } } else stopRest();
  }
  const doneCount = Object.values(sets).flat().filter(x => x.done).length, totalCount = Object.values(sets).flat().length;
  async function finish() {
    if (saving.current) return; saving.current = true;
    stopRest();
    await db.addLog({ date: new Date().toISOString(), session, entries: toEntries(sets) });
    await db.saveDraft(undefined); setSaved(true); onFinished();
  }

  if (saved) {
    const all = Object.entries(sets), doneSets = all.flatMap(([, arr]) => arr).filter(x => x.done);
    const volume = Math.round(all.reduce((t, [id, arr]) => t + (EXERCISES[id].unit === 'kg' ? arr.filter(x => x.done).reduce((a, x) => a + x.kg * x.reps, 0) : 0), 0));
    const doneEx = all.filter(([, arr]) => arr.some(x => x.done)).length;
    const nextS = (session === 'A' ? 'B' : session === 'B' ? 'C' : 'A') as SessionId;
    return (
      <div className="pad done-screen">
        <MuscleMap className="done-img" {...musclesOf(plan)} />
        <h1>Séance enregistrée</h1>
        <p className="mute">Bravo. Tes nouveaux poids sont calculés.</p>
        <div className="stats three">
          <div className="stat"><b>{doneSets.length}</b><span>{doneSets.length > 1 ? 'séries faites' : 'série faite'}</span></div>
          <div className="stat"><b>{doneEx}</b><span>{doneEx > 1 ? 'exercices' : 'exercice'}</span></div>
          <div className="stat"><b>{volume}<small> kg</small></b><span>soulevés en tout</span></div>
        </div>
        <div className="card next"><div className="sess-head"><div><span className="pchip blue">Prochaine séance</span><h2>{titles[nextS]}</h2><p className="tag">Repose-toi un jour avant.</p></div><MuscleMap {...musclesOf(allPlan[nextS])} /></div></div>
        <button className="primary" onClick={onSeeProgramme}>Voir mon programme</button>
      </div>
    );
  }

  return (
    <div className="pad">
      <div className="hero today-hero"><div><p className="mute">Ta séance du jour</p><h1>{titles[session]}</h1><p className="mute">{doneCount} série{doneCount > 1 ? 's' : ''} sur {totalCount}</p></div><MuscleMap {...musclesOf(plan)} label="Muscles travaillés aujourd'hui" /></div><div className="hero-bar"><div className="progress"><i style={{ width: `${(100 * doneCount) / Math.max(1, totalCount)}%` }} /></div></div>

      <AdviceCard a={advise(profile, logs, weights)[0]} onClick={onCoach} />
      {logs.length >= 4 && Date.now() - Number(localStorage.getItem('lastBackup') ?? 0) > MONTH && <p className="warn">Pense à ta sauvegarde : onglet Réglages, bouton « Sauvegarder ».</p>}
      <details className="card"><summary><h2>Pour commencer : mobilité, 5 minutes</h2></summary>
        <ul className="plain">{MOBILITY.map(m => <li key={m.name}><b>{m.name}</b><span>{m.detail}</span></li>)}</ul></details>

      {plan.map((p, n) => {
        const ex = EXERCISES[p.id], sg = sugg[p.id], last = history[p.id]?.at(-1), isOpen = open === p.id, arr = sets[p.id];
        const allDone = arr.every(x => x.done);
        const unit = ex.unit === 'sec' ? 's' : 'rép.';
        return (
          <div key={p.id} className={'card ex' + (allDone ? ' done' : '')}>
            <div className="ex-head" onClick={() => setOpen(isOpen ? '' : p.id)}>
              <img className="thumb" src={`./img/${profileSex === 'femme' ? 'ex-f' : 'ex'}/${p.id}.webp`} alt="" loading="lazy" /><div className="ex-main"><div className="tag">{n + 1} sur {plan.length}{p.swappedFrom ? ` · remplace ${EXERCISES[p.swappedFrom].name}` : ''}</div><h3>{ex.name}</h3>
                <div className="tag">{p.sets} × {ex.repMin}-{ex.repMax} {unit}, repos {fmt(ex.restSec)}</div></div>
              <div className="ex-kg">{ex.unit === 'kg' ? (sg.kg === null ? (startKg(ex, profile) ? <b>≈ {kgTxt(startKg(ex, profile)!)} kg</b> : <span className="find">Poids à choisir</span>) : <b>{kgTxt(sg.kg)} kg</b>) : <b>{ex.unit === 'sec' ? 'Au temps' : 'Sans charge'}</b>}{allDone && <span className="ok">✓</span>}</div>
            </div>
            {isOpen && <>
              <button className="link" onClick={() => onOpen(p.id)}>▶ Voir le mouvement en 3D</button>
              <p className={'hint ' + sg.note}>{NOTE_TEXT[sg.note]}{sg.note === 'trouver' && startKg(ex, profile) ? ` Pour tes ${String(profile.weightKg).replace('.', ',')} kg, commence vers ${kgTxt(startKg(ex, profile)!)} kg${PER_HAND.has(ex.id) ? ' par haltère' : ''}.` : ''}{sg.note === 'trouver' && ex.unit === 'kg' ? ' Règle avec + et −.' : ''}</p>
              {ex.unit === 'kg' && <p className={'fail ' + (toFailure(ex) ? 'yes' : 'no')}>{toFailure(ex) ? 'Dernière série : va jusqu\'à l\'échec. Tu t\'arrêtes quand le geste ne passe plus proprement.' : 'Barre lourde : garde 1 répétition en réserve, ou demande une parade.'}</p>}
              {conseilFor(mo, p.id) && <p className={'fail ' + (conseilFor(mo, p.id)!.kind === 'ideal' ? 'fit' : 'no')}><b>Pour ta morphologie : </b>{conseilFor(mo, p.id)!.text}</p>}
              {ex.tip && <p className="tag">{ex.tip}</p>}
              {last && <p className="tag">Dernière fois : {last.filter(s => s.reps > 0).map(s => (ex.unit === 'kg' ? `${kgTxt(s.kg)} kg × ${s.reps}` : `${s.reps} ${unit}`)).join(' · ') || 'rien de noté'}</p>}
              {arr.map((s, i) => (
                <div key={i} className={'set-row' + (s.done ? ' done' : '')}>
                  <span className="set-n">{i + 1}</span>
                  {ex.unit === 'kg' && <Stepper value={s.kg} step={2.5} min={0} max={500} unit="kg" onChange={v => edit(p.id, i, { kg: v })} />}
                  <Stepper value={s.reps} step={ex.unit === 'sec' ? 5 : 1} min={0} max={ex.unit === 'sec' ? 600 : 50} unit={unit} onChange={v => edit(p.id, i, { reps: v })} />
                  <button className={'check' + (s.done ? ' on' : '')} aria-label="série faite" disabled={s.reps <= 0 || (ex.unit === 'kg' && s.kg <= 0)} onClick={() => check(p.id, i)}>✓</button>
                </div>
              ))}
            </>}
          </div>
        );
      })}

      <div className="card"><h2>Pour finir : {CARDIO[session].name}</h2><p>{CARDIO[session].detail}</p></div>
      <button className="primary" disabled={doneCount === 0} onClick={finish}>Terminer la séance</button>
      {doneCount === 0 && <p className="mute center">Coche au moins une série pour enregistrer la séance.</p>}

      {rest > 0 && <div className="rest"><i className="rest-bar" style={{ width: `${Math.min(100, (100 * rest) / Math.max(1, restTotal))}%` }} /><div><div className="tag">Repos</div><div className="t">{fmt(rest)}</div></div><div className="rest-btns"><button onClick={() => startRest(rest + 30)}>+30 s</button><button onClick={stopRest}>Passer</button></div></div>}
    </div>
  );
}
