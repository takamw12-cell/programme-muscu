import { SexContext } from '../MuscleMap';
import { useContext } from 'react';
import { EXERCISES, MUSCLE_LABEL } from '../data/exercises';
import { CARDIO, type SessionId } from '../data/sessions';
import { MuscleMap, musclesOf } from '../MuscleMap';
import type { PlannedExercise } from '../logic/program';
import type { WorkoutLog } from '../store/db';
import { ExerciseStage } from '../three/ExerciseStage';

/** Les 7 jours de la semaine en cours, avec les séances déjà faites. */
function week(logs: WorkoutLog[], next: SessionId) {
  const now = new Date(), monday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - ((now.getDay() + 6) % 7));
  const out = ['L', 'M', 'M', 'J', 'V', 'S', 'D'].map((label, i) => {
    const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + i), key = d.toDateString();
    return { label, day: d.getDate(), today: key === now.toDateString(), past: d < new Date(now.getFullYear(), now.getMonth(), now.getDate()), done: logs.find(l => new Date(l.date).toDateString() === key)?.session as SessionId | undefined, plan: undefined as SessionId | undefined };
  });
  // les séances qui restent se placent sur lundi, mercredi, vendredi (ou le jour même)
  let left = 3 - out.filter(d => d.done).length, s = next;
  for (const i of [0, 2, 4, 5, 6]) { const d = out[i]; if (left > 0 && !d.done && !d.past && (i <= 4 || left > 0)) { d.plan = s; s = s === 'A' ? 'B' : s === 'B' ? 'C' : 'A'; left--; } }
  return out;
}

export function Programme({ plan, titles, logs, next, onOpen }: { plan: Record<SessionId, PlannedExercise[]>; titles: Record<SessionId, string>; logs: WorkoutLog[]; next: SessionId; onOpen(id: string): void }) {
  const profileSex = useContext(SexContext);
  const days = week(logs, next), doneCount = days.filter(d => d.done).length;
  return (
    <div className="pad">
      <div className="hero"><h1>Ton programme</h1></div>
      <div className="card weekcard"><h2>Cette semaine : {doneCount} séance{doneCount > 1 ? 's' : ''} sur 3</h2>
        <div className="week">{days.map((d, i) => <div key={i} className={'wday' + (d.today ? ' today' : '') + (d.done ? ' done' : d.plan ? ' plan' : '')}><span>{d.label} {d.day}</span><b>{d.done ?? d.plan ?? '·'}</b></div>)}</div>
        <p className="tag">{doneCount >= 3 ? 'Semaine complète. Repose-toi.' : 'Vert : séance faite. Bleu : séance prévue.'}</p></div>
      <div className="facts"><span>3 séances par semaine</span><span>1 jour de repos entre deux</span><span>65 à 75 minutes</span></div>
      {(['A', 'B', 'C'] as SessionId[]).map(s => (
        <div className={'card' + (s === next ? ' next' : '')} key={s}>
          <div className="sess-head"><div>{s === next && <span className="pchip blue">Prochaine séance</span>}<h2>{titles[s]}</h2><p className="tag">{plan[s].length} exercices, 65 à 75 minutes</p></div><MuscleMap {...musclesOf(plan[s])} label="Muscles travaillés" /></div>
          <ul className="plain click">{plan[s].map(p => { const ex = EXERCISES[p.id]; return (
            <li key={p.id} onClick={() => onOpen(p.id)}><img className="thumb" src={`./img/${profileSex === 'femme' ? 'ex-f' : 'ex'}/${p.id}.webp`} alt="" loading="lazy" /><b>{ex.name}<small>{p.sets} séries · {ex.repMin} à {ex.repMax}{ex.unit === 'sec' ? ' s' : ' rép.'}</small></b><span className="chev">›</span></li>); })}
            <li className="static"><span className="thumb cardio" aria-hidden>♥</span><b>{CARDIO[s].name}<small>10 à 12 min</small></b></li>
          </ul></div>
      ))}
      <h2 className="sec">Les 3 règles du poids</h2>
      <div className="rules3">
        <div><b>1</b><span>Dernière série de chaque exercice : jusqu'à l'échec. Squat, développé couché et soulevé : garde 1 répétition.</span></div>
        <div><b>2</b><span>Toutes les séries au maximum ? Le poids monte à la séance suivante.</span></div>
        <div><b>3</b><span>3 séances sans progrès ? Le poids baisse de 10 %, puis tu remontes.</span></div>
      </div>
    </div>
  );
}

export function ExerciseSheet({ id, onClose }: { id: string; onClose(): void }) {
  const ex = EXERCISES[id];
  return (
    <div className="sheet">
      <button className="back" onClick={onClose} aria-label="Retour">‹ Retour</button>
      <ExerciseStage exerciseId={id} title={ex.name} subtitle={`${ex.sets} séries · ${ex.repMin} à ${ex.repMax} ${ex.unit === 'sec' ? 'secondes' : 'répétitions'}`} />
      <div className="pad">
        <div className="chips">{ex.primary.map(m => <span className="chip" key={m}>{MUSCLE_LABEL[m]}</span>)}{ex.secondary.map(m => <span className="chip sec" key={m}>{MUSCLE_LABEL[m]}</span>)}</div>
        <p className="tag">Matériel : {ex.equipment}. Fais tourner le personnage avec le doigt. Sa silhouette suit ta taille, ton poids et ta photo.</p>
        <div className="card musc"><div><h2>Muscles ciblés</h2><p>{ex.primary.map(m => MUSCLE_LABEL[m]).join(', ')}</p>{ex.secondary.length > 0 && <p className="tag">Aident aussi : {ex.secondary.map(m => MUSCLE_LABEL[m]).join(', ').toLowerCase()}</p>}<div className="legend"><span className="p"><i />Principal</span>{ex.secondary.length > 0 && <span className="s"><i />Aide</span>}</div></div><MuscleMap primary={ex.primary} secondary={ex.secondary} /></div>
        <div className="card"><h2>Comment faire</h2><ol>{ex.steps.map(s => <li key={s}>{s}</li>)}</ol></div>
        <div className="card"><h2>Erreurs à éviter</h2><ul className="bad">{ex.mistakes.map(s => <li key={s}>{s}</li>)}</ul></div>
      </div>
    </div>
  );
}
