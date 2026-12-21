import { useContext, useEffect, useRef, useState } from 'react';
import { ShapeContext } from '../logic/shape';
import type { MuscleId } from '../data/exercises';
import { createStage, webglAvailable, type Stage } from './stage';

export function ExerciseStage({ exerciseId, title, subtitle, freezeT, freezeAz, map }: { exerciseId: string; title: string; subtitle?: string; freezeT?: number; freezeAz?: number; map?: MuscleId[] }) {
  const host = useRef<HTMLDivElement>(null), stage = useRef<Stage | null>(null);
  const shape = useContext(ShapeContext);
  const [cue, setCue] = useState({ html: 'Chargement…', effort: false });
  const [playing, setPlaying] = useState(true), [slow, setSlow] = useState(false), [anat, setAnat] = useState(false), [failed, setFailed] = useState(false), [why, setWhy] = useState('');
  const sex = shape.top ? 'f' : 'h';
  useEffect(() => {
    if (!host.current) return;
    const fail = (e: unknown) => {
      const msg = e instanceof Error ? e.message : String(e ?? ''); setWhy(msg); setFailed(true);
      // fichier introuvable : la page date d'une ancienne version -> un seul rechargement
      if (/introuvable|Failed to fetch|Load failed/i.test(msg) && !sessionStorage.getItem('reloaded3d')) { sessionStorage.setItem('reloaded3d', '1'); location.reload(); }
    };
    if (!webglAvailable()) { fail(new Error('WebGL coupé sur ce navigateur')); return; }
    let s: Stage;
    try { s = createStage(host.current, { onCue: (html, effort) => setCue({ html, effort }), freezeT, freezeAz, map, shape }); }
    catch (e) { fail(e); return; }
    stage.current = s; s.ready.then(() => { if (new URLSearchParams(location.search).get('anat')) { s.anatomy(true); setAnat(true); } }).catch(fail);
    return () => { s.dispose(); stage.current = null; };
  }, [freezeT, freezeAz, shape]);
  useEffect(() => { stage.current?.setExercise(exerciseId); setPlaying(true); setSlow(false); }, [exerciseId, failed]);
  return (
    <div className="stage">
      <div className="stage-canvas" ref={host} />
      <div className="stage-title">{subtitle && <small>{subtitle}</small>}<h1>{title}</h1></div>
      {failed ? <><video className="stage-video" src={`./vid/${sex}/${exerciseId}.mp4`} poster={`./img/${sex === 'f' ? 'ex-f' : 'ex'}/${exerciseId}.webp`} autoPlay loop muted playsInline aria-label={`Démonstration : ${title}`} /><p className="stage-why">Vue 3D coupée sur ce navigateur : voici la vidéo. {why && <span>({why})</span>}</p></> : <>
        <div className={'cue' + (cue.effort ? ' effort' : '')} dangerouslySetInnerHTML={{ __html: cue.html }} />
        <div className="stage-ctrl">
          <button className={playing ? 'on' : ''} onClick={() => setPlaying(stage.current?.toggle() ?? true)}>{playing ? 'Pause' : 'Lecture'}</button>
          <button className={slow ? 'on' : ''} onClick={() => setSlow(stage.current?.slow() ?? false)}>Ralenti</button>
          <button className={anat ? 'on' : ''} aria-pressed={anat} onClick={() => { stage.current?.anatomy(!anat); setAnat(!anat); }}>Muscles</button>
        </div>
      </>}
    </div>
  );
}
