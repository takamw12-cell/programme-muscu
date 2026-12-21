import { SexContext } from '../MuscleMap';
import { useContext } from 'react';
import { morpho } from '../logic/morpho';
import { EXERCISES } from '../data/exercises';
import { MuscleMap, ZONE_MUSCLES } from '../MuscleMap';
import { useEffect, useMemo, useState } from 'react';
import { ZONE_LABEL } from '../data/exercises';
import { measure } from '../body/measure';
import { priorities, postureNotes } from '../logic/priorities';
import { db, type BodyRecord, type Measures, type Profile } from '../store/db';
import { StylePicker } from './Onboarding';

const ERR = { personne: 'Je ne vois personne sur la photo de face. Reprends la photo.', coupe: 'Le corps est coupé ou caché sur la photo de face. On doit voir les épaules, les hanches et les chevilles.' };

async function toImage(file: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(file), img = new Image();
  img.src = url;
  try { await img.decode(); } finally { URL.revokeObjectURL(url); }
  return img;
}
function Photo({ blob, label }: { blob?: Blob; label: string }) {
  const url = useMemo(() => (blob ? URL.createObjectURL(blob) : ''), [blob]);
  useEffect(() => () => { if (url) URL.revokeObjectURL(url); }, [url]);
  return <figure className="photo">{url ? <img src={url} alt={label} /> : <div className="ph"><span>+</span>Ajouter</div>}<figcaption>{label}</figcaption></figure>;
}

export function Body({ profile, body, onProfile, reload }: { profile: Profile; body: BodyRecord[]; onProfile(p: Profile): void; reload(): Promise<void> }) {
  const [front, setFront] = useState<Blob>(), [side, setSide] = useState<Blob>();
  const [busy, setBusy] = useState(false), [msg, setMsg] = useState('');
  const last = body.at(-1), first = body.find(b => b.front);
  const m: Measures | undefined = last?.measures;
  const profileSex = useContext(SexContext);
  const mo = morpho(profile, m);
  const prio = priorities(profile, m), notes = m ? postureNotes(m) : [];

  async function analyse() {
    if (!front) return;
    setBusy(true); setMsg('');
    try {
      const { detect } = await import('../body/detect');
      const f = await detect(await toImage(front));
      const s = side ? await detect(await toImage(side)) : undefined;
      const r = measure(f, s);
      if ('error' in r) setMsg(ERR[r.error]);
      else { await db.addBody({ date: new Date().toISOString(), measures: r, front, side }); setFront(undefined); setSide(undefined); await reload(); }
    } catch { setMsg('L\'analyse n\'a pas pu démarrer sur ce téléphone. Tes priorités viennent alors de tes réponses.'); }
    setBusy(false);
  }
  const pick = (set: (b: Blob) => void) => (e: React.ChangeEvent<HTMLInputElement>) => { const f = e.target.files?.[0]; if (f) set(f); e.target.value = ''; };

  return (
    <div className="pad">
      <div className="hero"><h1>Mon corps</h1><p className="mute">Ton objectif, tes priorités, tes photos</p></div>

      <div className="card"><h2>Le corps que tu veux</h2>
        <StylePicker sex={profile.sex} value={profile.style} onChange={v => onProfile({ ...profile, style: v })} /></div>

      <div className="card"><h2>Tes priorités</h2>
        <div className="prios">{prio.map(p => <div className="prio-row" key={p.zone}><MuscleMap primary={ZONE_MUSCLES[p.zone]} /><div><b>{ZONE_LABEL[p.zone]}</b><span>{p.reason}</span></div></div>)}</div>
        <p className="tag">Ton programme ajoute des séries pour ces zones et les place plus tôt dans la séance.</p></div>

      <div className="card"><h2>Ta morphologie</h2>
        {mo.traits.length > 0 ? <div className="chips">{mo.traits.map(t => <span className="chip" key={t.id} title={t.detail}>{t.label}</span>)}</div> : null}
        {!mo.fromPhoto && <p className="tag">Ajoute une photo de face plus bas : je lis la longueur de tes cuisses, de tes bras et la largeur de tes épaules, puis j'adapte mes conseils.</p>}
        {mo.traits.map(t => <p className="tag" key={t.id}>{t.label} : {t.detail}</p>)}
        {mo.fromPhoto && <p className="tag">Ces proportions viennent de ta photo. C'est une indication : confirme-la à la salle.</p>}</div>

      {mo.conseils.length > 0 && <div className="card"><h2>Les exercices faits pour toi</h2>
        <ul className="plain morpho">{mo.conseils.map(c => <li key={c.ex} className={c.kind}><img className="thumb" src={`./img/${profileSex === 'femme' ? 'ex-f' : 'ex'}/${c.ex}.webp`} alt="" loading="lazy" /><b>{EXERCISES[c.ex].name}<span className={'pchip ' + (c.kind === 'ideal' ? 'green' : 'orange')}>{c.kind === 'ideal' ? 'Idéal pour toi' : 'À adapter'}</span><small>{c.text}</small></b></li>)}</ul></div>}

      <div className="card"><h2>Tes photos</h2>
        <p className="mute">Tiens-toi debout, bras le long du corps, le corps entier dans l'image. Les photos restent dans ce téléphone. Rien n'est envoyé.</p>
        <div className="two">
          <label className="pickphoto"><input type="file" accept="image/*" capture="environment" onChange={pick(setFront)} /><Photo blob={front} label="De face" /></label>
          <label className="pickphoto"><input type="file" accept="image/*" capture="environment" onChange={pick(setSide)} /><Photo blob={side} label="De profil (option)" /></label>
        </div>
        <button className="primary" disabled={!front || busy} onClick={analyse}>{busy ? 'Analyse en cours…' : 'Analyser'}</button>
        {msg && <p className="warn">{msg}</p>}
      </div>

      {m && <div className="card"><h2>Tes mesures</h2>
        <ul className="plain">
          <li className="static"><b>Épaules / hanches</b><span>{m.shoulderHipRatio.toFixed(2).replace('.', ',')}</span></li>
          <li className="static"><b>Inclinaison des épaules</b><span>{m.shoulderTiltDeg}°</span></li>
          <li className="static"><b>Inclinaison du bassin</b><span>{m.hipTiltDeg}°</span></li>
          {m.headForwardDeg !== undefined && <li className="static"><b>Tête vers l'avant</b><span>{m.headForwardDeg}°</span></li>}
        </ul>
        {notes.map(n => <p className="tag" key={n}>{n}</p>)}
        <p className="tag">La photo mesure la carrure et la posture. Elle ne mesure pas le muscle ni la graisse. Pour suivre tes progrès, compare tes photos et tes poids.</p></div>}

      {first && last?.front && first !== last && <div className="card"><h2>Avant / après</h2><div className="two"><Photo blob={first.front} label={first.date.slice(0, 10)} /><Photo blob={last.front} label={last.date.slice(0, 10)} /></div></div>}
      {body.some(b => b.front || b.side) && <button className="danger" onClick={async () => { if (confirm('Effacer toutes tes photos ? Les mesures restent.')) { await db.clearPhotos(); await reload(); } }}>Effacer mes photos</button>}
    </div>
  );
}
