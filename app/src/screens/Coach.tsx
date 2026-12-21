import { useContext, useState } from 'react';
import { morpho } from '../logic/morpho';
import { EXERCISES } from '../data/exercises';
import { SexContext } from '../MuscleMap';
import { advise, currentKg, etaWeeks, fuel, weekStreak, type Advice, type AdviceKind } from '../logic/coach';
import { targets } from '../logic/nutrition';
import { db, type Measures, type Profile, type WeighIn, type WorkoutLog } from '../store/db';

const ICON: Record<AdviceKind, string> = {
  seance: 'M4 9v6M7 6v12M17 6v12M20 9v6M7 12h10', repos: 'M20 14a8 8 0 1 1-9.5-9.8A6.5 6.5 0 0 0 20 14z', pesee: 'M5 4h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1zM8.5 9a5 5 0 0 1 7 0M12 9.5l1.5-2',
  calories: 'M12 3c1 3 4 4.5 4 8.5a4 4 0 0 1-8 0c0-1.5.6-2.6 1.5-3.5.2 1.4.9 2 1.5 2C11 8 10.500 5.500 12 3zM8 20h8', proteines: 'M7 3v7a2 2 0 0 0 4 0V3M9 3v18M17 3c-2 2-2.5 5-2.5 8H17zM17 11v10',
  progres: 'M4 18l5-6 4 3 7-9M15 6h5v5', serie: 'M12 3l2.6 5.6 6 .7-4.5 4.1 1.3 6L12 16.400 6.600 19.400l1.300-6L3.400 9.300l6-.7z', leger: 'M12 4v12M7 11l5 5 5-5M5 20h14', sommeil: 'M20 14a8 8 0 1 1-9.5-9.8A6.5 6.5 0 0 0 20 14z', delai: 'M12 7v5l3 2M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18z',
};
export function AdviceCard({ a, onClick }: { a: Advice; onClick?(): void }) {
  const inner = <><span className="adv-ic" aria-hidden><svg viewBox="0 0 24 24"><path d={ICON[a.kind]} /></svg></span><span className="adv-tx"><b>{a.title}</b><span>{a.text}</span></span>{onClick && <span className="chev" aria-hidden>›</span>}</>;
  return onClick ? <button type="button" className={'adv ' + a.tone} onClick={onClick}>{inner}</button> : <div className={'adv ' + a.tone}>{inner}</div>;
}

const fr = (n: number) => n.toFixed(1).replace('.', ',').replace(/,0$/, '');
function Curve({ weights, target }: { weights: WeighIn[]; target?: number }) {
  const w = [...weights].sort((a, b) => a.date.localeCompare(b.date)).slice(-12);
  if (w.length < 2) return null;
  const ks = [...w.map(x => x.kg), ...(target ? [target] : [])], lo = Math.min(...ks) - 0.5, hi = Math.max(...ks) + 0.5;
  const x = (i: number) => 14 + (i * 292) / (w.length - 1), y = (kg: number) => 96 - ((kg - lo) / (hi - lo)) * 80;
  return (
    <svg className="curve" viewBox="0 0 320 110" role="img" aria-label={`Courbe de poids : de ${fr(w[0].kg)} à ${fr(w.at(-1)!.kg)} kg`}>
      {target && <><line x1="14" x2="306" y1={y(target)} y2={y(target)} className="cv-target" /><text x="306" y={y(target) - 5} textAnchor="end" className="cv-lab">But {fr(target)} kg</text></>}
      <polyline points={w.map((p, i) => `${x(i)},${y(p.kg)}`).join(' ')} className="cv-line" />
      {w.map((p, i) => <circle key={p.date} cx={x(i)} cy={y(p.kg)} r={i === w.length - 1 ? 5 : 3} className="cv-dot" />)}
    </svg>
  );
}

export function Coach({ profile, logs, weights, measures, onClose, onProfile, reload, onBody }: { profile: Profile; logs: WorkoutLog[]; weights: WeighIn[]; measures?: Measures; onBody(): void; onClose(): void; onProfile(p: Profile): Promise<void>; reload(): Promise<void> }) {
  const kg = currentKg(profile, weights), f = fuel(profile, weights), t = targets({ ...profile, weightKg: kg });
  const [val, setVal] = useState(''), [goalVal, setGoalVal] = useState(profile.targetKg ? String(profile.targetKg) : ''), [msg, setMsg] = useState('');
  const num = (s: string) => { const n = parseFloat(s.replace(',', '.')); return n >= 35 && n <= 250 ? Math.round(n * 10) / 10 : null; };
  async function weigh() { const n = num(val); if (!n) { setMsg('Écris un poids entre 35 et 250 kg.'); return; } await db.addWeight({ date: new Date().toISOString(), kg: n }); await onProfile({ ...profile, weightKg: n }); setVal(''); setMsg('Pesée enregistrée.'); await reload(); }
  async function saveGoal() { const n = goalVal.trim() === '' ? undefined : num(goalVal) ?? undefined; if (goalVal.trim() !== '' && !n) { setMsg('Écris un poids entre 35 et 250 kg.'); return; } await onProfile({ ...profile, targetKg: n }); setMsg(n ? 'Poids visé enregistré.' : 'Poids visé retiré.'); }
  const mo = morpho(profile, measures), sex = useContext(SexContext);
  const eta = etaWeeks(profile, weights), streak = weekStreak(logs), list = advise(profile, logs, weights);
  return (
    <div className="sheet coach">
      <button className="back" onClick={onClose} aria-label="Retour">‹ Retour</button>
      <div className="pad">
        <div className="hero"><h1>Ton coach</h1><p className="mute">Il lit tes séances et tes pesées, puis il te dit quoi faire.</p></div>
        <div className="stats three">
          <div className="stat"><b>{fr(kg)}<small> kg</small></b><span>ton poids</span></div>
          <div className="stat"><b>{f.kcal}</b><span>kcal par jour</span></div>
          <div className="stat"><b>{Math.round(kg * 1.6)}<small> g</small></b><span>protéines</span></div>
        </div>
        <h2 className="sec">À faire maintenant</h2>
        <div className="advs">{list.slice(0, 3).map(a => <AdviceCard key={a.kind} a={a} />)}</div>

        <h2 className="sec">Les exercices faits pour toi</h2>
        {mo.traits.length > 0 && <div className="chips">{mo.traits.map(t => <span className="chip" key={t.id}>{t.label}</span>)}</div>}
        <ul className="plain morpho card">{mo.conseils.slice(0, 4).map(c => <li key={c.ex} className={c.kind}><img className="thumb" src={`./img/${sex === 'femme' ? 'ex-f' : 'ex'}/${c.ex}.webp`} alt="" loading="lazy" /><b>{EXERCISES[c.ex].name}<span className={'pchip ' + (c.kind === 'ideal' ? 'green' : 'orange')}>{c.kind === 'ideal' ? 'Idéal pour toi' : 'À adapter'}</span><small>{c.text}</small></b></li>)}</ul>
        {!mo.fromPhoto && <button type="button" className="adv go" onClick={onBody}><span className="adv-ic" aria-hidden><svg viewBox="0 0 24 24"><path d="M4 8h3l2-3h6l2 3h3v11H4zM12 17a4 4 0 1 0 0-8 4 4 0 0 0 0 8z" /></svg></span><span className="adv-tx"><b>Ajoute ta photo de face</b><span>Je lis la longueur de tes cuisses et de tes bras, puis j'adapte ces conseils à ton corps.</span></span><span className="chev" aria-hidden>›</span></button>}

        <div className="card"><h2>Ta pesée de la semaine</h2>
          <Curve weights={weights} target={profile.targetKg} />
          {weights.length < 2 && <p className="tag">Pèse-toi le matin, à jeun, une fois par semaine. La courbe apparaît à la 2e pesée.</p>}
          <div className="inline-form"><label>Poids de ce matin<span><input inputMode="decimal" value={val} placeholder={fr(kg)} onChange={e => setVal(e.target.value)} /><em>kg</em></span></label><button className="primary small" onClick={weigh} disabled={!val.trim()}>Enregistrer</button></div>
          <div className="inline-form"><label>Poids visé (facultatif)<span><input inputMode="decimal" value={goalVal} placeholder="—" onChange={e => setGoalVal(e.target.value)} /><em>kg</em></span></label><button className="ghost small" onClick={saveGoal}>Valider</button></div>
          {msg && <p className="tag" role="status">{msg}</p>}
          {eta !== null && eta > 0 && <p className="hint garder">À ce rythme : {fr(profile.targetKg!)} kg dans environ {eta} semaines.</p>}
        </div>

        <div className="card"><h2>Tes calories</h2>
          <div className="fuel"><div><b>{t.maintenance}</b><span>entretien</span></div><i aria-hidden>→</i><div className="on"><b>{f.kcal}</b><span>ton but{f.delta ? ` (${f.delta > 0 ? '+' : '−'}${Math.abs(f.delta)})` : ''}</span></div></div>
          <p>{f.text}</p></div>

        {list.length > 3 && <><h2 className="sec">Tes autres conseils</h2><div className="advs">{list.slice(3).map(a => <AdviceCard key={a.kind} a={a} />)}</div></>}
        {streak > 0 && <p className="tag center">{streak} semaine{streak > 1 ? 's' : ''} complète{streak > 1 ? 's' : ''} d'affilée.</p>}
        <p className="tag center">Ces conseils sont généraux. Ils ne remplacent pas un médecin.</p>
      </div>
    </div>
  );
}
