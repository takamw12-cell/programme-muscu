import { useMemo, useState } from 'react';
import { ExerciseStage } from './three/ExerciseStage';
import { EXERCISES } from './data/exercises';
import { nextSession, personalise } from './logic/program';
import { priorities } from './logic/priorities';
import { db, type Profile } from './store/db';
import { useStore } from './store/useStore';
import { Onboarding } from './screens/Onboarding';
import { Today } from './screens/Today';
import { Programme, ExerciseSheet } from './screens/Programme';
import { Body } from './screens/Body';
import { Food } from './screens/Food';
import { Settings } from './screens/Settings';
import { Coach } from './screens/Coach';
import { SexContext } from './MuscleMap';
import { sessionsFor } from './data/sessions';
import { SHAPE_F, SHAPE_H, ShapeContext, shapeFor } from './logic/shape';

type Tab = 'today' | 'programme' | 'body' | 'food' | 'settings';
const TABS: [Tab, string, string][] = [
  ['today', 'Séance', 'M4 9v6M7 6v12M17 6v12M20 9v6M7 12h10'],
  ['programme', 'Programme', 'M8 3v3M16 3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM8 13h3M8 16h6'],
  ['body', 'Mon corps', 'M12 3a2 2 0 1 1 0 4 2 2 0 0 1 0-4zM6 9h12M12 9v5M12 14l-3 7M12 14l3 7'],
  ['food', 'Manger', 'M7 3v7a2 2 0 0 0 4 0V3M9 3v18M17 3c-2 2-2.5 5-2.5 8H17zM17 11v10'],
  ['settings', 'Réglages', 'M4 7h9M17 7h3M4 17h3M11 17h9M15 5v4M9 15v4'],
];

export default function App() {
  const q = new URLSearchParams(location.search);
  const shot = q.get('shot');
  const map = q.get('map');
  if (map !== null) return <div className="shot map"><ExerciseStage exerciseId="squat" title="" map={map.split(',').filter(Boolean) as any} freezeT={0} freezeAz={+(q.get('az') ?? 0)} /></div>;
  if (shot) return <ShapeContext.Provider value={q.has('h') ? shapeFor({ sex: q.get('sexe') === 'f' ? 'femme' : 'homme', heightCm: +q.get('h')!, weightKg: +(q.get('kg') ?? 75) }, q.has('r') ? { shoulderHipRatio: +q.get('r')!, shoulderTiltDeg: 0, hipTiltDeg: 0 } : undefined) : q.get('sexe') === 'f' ? SHAPE_F : SHAPE_H}><div className={'shot' + (q.has('clean') ? ' clean' : '')}><ExerciseStage exerciseId={shot} title={EXERCISES[shot]?.name ?? shot} freezeT={q.has('t') ? +q.get('t')! : undefined} freezeAz={q.has('az') ? +q.get('az')! : undefined} /></div></ShapeContext.Provider>;
  return <Main />;
}

function Main() {
  const store = useStore();
  const [tab, setTab] = useState<Tab>((new URLSearchParams(location.search).get('tab') as Tab) || 'today'), [sheet, setSheet] = useState<string | null>(new URLSearchParams(location.search).get('sheet'));
  // la séance du jour reste la même tant que l'écran est ouvert, même après « Terminer »
  const [session, setSession] = useState<ReturnType<typeof nextSession> | null>(null);
  const { profile, logs, body, weights } = store;
  const [coach, setCoach] = useState(false);
  const plan = useMemo(() => (profile ? personalise(profile, priorities(profile, body.at(-1)?.measures).map(p => p.zone)) : null), [profile, body]);
  const saveProfile = async (p: Profile) => { await db.saveProfile(p); await store.reload(); };

  if (!store.loaded) return <main className="app center pad"><p className="mute">Chargement…</p></main>;
  if (!profile || !plan) return <main className="app"><Onboarding onDone={saveProfile} onRestored={store.reload} /></main>;
  const current = session ?? nextSession(logs), titles = sessionsFor(profile).titles;
  const shape = shapeFor({ ...profile, weightKg: weights.length ? [...weights].sort((a, b) => a.date.localeCompare(b.date)).at(-1)!.kg : profile.weightKg }, body.at(-1)?.measures);
  return (<ShapeContext.Provider value={shape}><SexContext.Provider value={profile.sex}>
    {coach && !sheet && <main className="app"><Coach profile={profile} logs={logs} weights={weights} measures={body.at(-1)?.measures} onBody={() => { setCoach(false); setTab('body'); scrollTo(0, 0); }} onClose={() => setCoach(false)} onProfile={saveProfile} reload={store.reload} /></main>}
    {sheet && <main className="app"><ExerciseSheet id={sheet} onClose={() => setSheet(null)} /></main>}
    <div className="app" hidden={!!sheet || coach}>
      <main>
      {tab === 'today' && <Today key={current} session={current} plan={plan[current]} allPlan={plan} titles={titles} profile={profile} weights={weights} measures={body.at(-1)?.measures} onCoach={() => { setCoach(true); scrollTo(0, 0); }} logs={logs} onOpen={setSheet} onFinished={() => { setSession(current); store.reload(); }} onSeeProgramme={() => { setTab('programme'); scrollTo(0, 0); }} />}
      {tab === 'programme' && <Programme plan={plan} titles={titles} logs={logs} next={nextSession(logs)} onOpen={setSheet} />}
      {tab === 'body' && <Body profile={profile} body={body} onProfile={saveProfile} reload={store.reload} />}
      {tab === 'food' && <Food profile={profile} />}
      {tab === 'settings' && <Settings profile={profile} onProfile={saveProfile} reload={store.reload} logCount={logs.length} />}
      </main>
      <nav className="tabs" aria-label="Onglets">{TABS.map(([t, label, icon]) => <button key={t} className={tab === t ? 'on' : ''} onClick={() => { if (t === 'today' && tab !== 'today') setSession(null); setTab(t); scrollTo(0, 0); }}><svg viewBox="0 0 24 24" aria-hidden><path d={icon} /></svg>{label}</button>)}</nav>
    </div>
  </SexContext.Provider></ShapeContext.Provider>);
}
