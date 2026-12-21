import { MuscleMap, SexContext, ZONE_MUSCLES } from '../MuscleMap';
import { useState } from 'react';
import { ZONE_LABEL, type Pain, type Zone } from '../data/exercises';
import { db, type Profile, accounts } from '../store/db';

const today = () => new Date().toISOString().slice(0, 10);
export const emptyProfile = (): Profile => ({ name: '', sex: 'homme', age: 25, heightCm: 178, weightKg: 75, level: 'debutant', goal: 'muscle', style: 'v', pains: [], diet: 'aucune', weakZones: [], createdAt: today() });
export const img = (name: string) => `./img/${name}.webp`;

export function Choice<T extends string>({ value, options, onChange }: { value: T; options: [T, string][]; onChange(v: T): void }) {
  return <div className="choice">{options.map(([v, l]) => <button key={v} type="button" className={v === value ? 'on' : ''} onClick={() => onChange(v)}>{l}</button>)}</div>;
}
export function Multi<T extends string>({ value, options, onChange, max }: { value: T[]; options: [T, string][]; onChange(v: T[]): void; max?: number }) {
  const toggle = (v: T) => onChange(value.includes(v) ? value.filter(x => x !== v) : max && value.length >= max ? value : [...value, v]);
  return <div className="choice">{options.map(([v, l]) => <button key={v} type="button" className={value.includes(v) ? 'on' : ''} onClick={() => toggle(v)}>{l}</button>)}</div>;
}
/** Choix en lignes : un titre, une phrase, une photo réelle à droite. */
export interface Row<T> { value: T; title: string; sub?: string; img?: string }
export function PhotoRows<T extends string>({ value, rows, onChange, tall }: { value: T; rows: Row<T>[]; onChange(v: T): void; tall?: boolean }) {
  return <div className={'rows' + (tall ? ' tall' : '')} role="radiogroup">{rows.map(r => (
    <button key={r.value} type="button" role="radio" aria-checked={r.value === value} className={'prow' + (r.value === value ? ' on' : '')} onClick={() => onChange(r.value)}>
      <span className="prow-txt"><b>{r.title}</b>{r.sub && <small>{r.sub}</small>}</span>
      {r.img && <img src={img(r.img)} alt="" loading="lazy" onError={e => { e.currentTarget.style.display = 'none'; }} />}
      <i className="tick" aria-hidden />
    </button>))}</div>;
}
const num = (s: string, min: number, max: number, fallback: number) => { const n = parseFloat(s.replace(',', '.')); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback; };

type Style = Profile['style'];
const STYLE_ROWS: Record<Profile['sex'], Row<Style>[]> = {
  homme: [
    { value: 'v', title: 'Athlétique en V', sub: 'Épaules larges, taille fine', img: 'style-v-h' },
    { value: 'massif', title: 'Massif', sub: 'Beaucoup de muscle partout', img: 'style-massif-h' },
    { value: 'sec', title: 'Sec et dessiné', sub: 'Muscles visibles, peu de gras', img: 'style-sec-h' }],
  femme: [
    { value: 'v', title: 'Athlétique', sub: 'Épaules et dos dessinés', img: 'style-v-f' },
    { value: 'massif', title: 'Musclée et forte', sub: 'Du muscle partout, de la force', img: 'style-massif-f' },
    { value: 'sec', title: 'Fine et tonique', sub: 'Muscles visibles, peu de gras', img: 'style-sec-f' }],
};
export function StylePicker({ sex, value, onChange }: { sex: Profile['sex']; value: Style; onChange(v: Style): void }) {
  return <PhotoRows tall value={value} rows={STYLE_ROWS[sex]} onChange={onChange} />;
}
const goalRows = (sex: Profile['sex']): Row<Profile['goal']>[] => sex === 'femme' ? [
  { value: 'galbe', title: 'Fessiers et jambes galbés', sub: 'Le programme met les fessiers en premier', img: 'goal-galbe' },
  { value: 'forme', title: 'Tonifier tout le corps', sub: 'Plus ferme, sans changer de poids', img: 'goal-forme-f' },
  { value: 'seche', title: 'Perdre du gras', sub: 'Tu gardes le muscle, tu manges un peu moins', img: 'goal-seche-f' },
  { value: 'muscle', title: 'Prendre du muscle', sub: 'Plus de force et de volume partout', img: 'goal-muscle-f' }] : [
  { value: 'muscle', title: 'Prendre du muscle', sub: 'Tu manges un peu plus que ton besoin', img: 'goal-muscle' },
  { value: 'seche', title: 'Perdre du gras', sub: 'Tu gardes le muscle, tu manges un peu moins', img: sex === 'homme' ? 'goal-seche-h' : 'goal-seche' },
  { value: 'forme', title: 'Rester en forme', sub: 'Force, souffle et souplesse', img: sex === 'homme' ? 'goal-forme-h' : 'goal-forme' }];
const LEVEL_ROWS: Row<Profile['level']>[] = [
  { value: 'debutant', title: 'Je débute', sub: 'Moins de 6 mois de salle. Tu commences sur des machines guidées.', img: 'ex/pec-machine' },
  { value: 'intermediaire', title: 'Plus de 6 mois', sub: 'Tu connais les mouvements de base avec la barre.', img: 'ex/squat' }];
const DIET_ROWS: Row<Profile['diet']>[] = [
  { value: 'aucune', title: 'Je mange de tout', img: 'repas-poulet-riz' },
  { value: 'halal', title: 'Halal', sub: 'Viande halal seulement', img: 'regime-halal' },
  { value: 'vegetarien', title: 'Végétarien', sub: 'Sans viande ni poisson', img: 'repas-tofu-riz' },
  { value: 'sans-lactose', title: 'Sans lactose', sub: 'Sans lait ni fromage blanc classique', img: 'regime-sans-lactose' }];
const CUISINE_ROWS: Row<NonNullable<Profile['cuisine']>>[] = [
  { value: 'afrique', title: 'Cuisine camerounaise', sub: 'Ndolé, poisson braisé, poulet DG, koki', img: 'cuisine-afrique' },
  { value: 'mixte', title: 'Les deux', sub: 'Un jour camerounais, un jour européen', img: 'cuisine-mixte' },
  { value: 'europe', title: 'Cuisine européenne', sub: 'Poulet, riz, flocons d\'avoine, fromage blanc', img: 'cuisine-europe' }];
const marksOf = (m: string) => m.startsWith('zone-') ? ZONE_MUSCLES[m.slice(5) as Zone] : m === 'douleur-genou' ? ['genou' as const] : m === 'douleur-dos' ? ['lombaires' as const] : [];
/** Choix de zones du corps : une carte par zone, avec le muscle coloré sur le personnage. */
export function MapCards<T extends string>({ value, options, onChange, max, cols }: { value: T[]; options: [T, string, string][]; onChange(v: T[]): void; max?: number; cols?: number }) {
  const toggle = (v: T) => onChange(value.includes(v) ? value.filter(x => x !== v) : max && value.length >= max ? value : [...value, v]);
  return <div className={'zgrid' + (cols === 3 ? ' c3' : '')}>{options.map(([z, l, map]) => (
    <button key={z} type="button" aria-pressed={value.includes(z)} className={'zcard' + (value.includes(z) ? ' on' : '')} onClick={() => toggle(z)}>
      <MuscleMap primary={marksOf(map)} /><b>{l}</b><i className="tick" aria-hidden />
    </button>))}</div>;
}
export function ZoneCards({ value, onChange, max }: { value: Zone[]; onChange(v: Zone[]): void; max?: number }) {
  return <MapCards value={value} max={max} onChange={onChange} options={ZONE_OPTS.map(([z, l]) => [z, l, 'zone-' + z])} />;
}
const PAIN_CARDS: [Pain, string, string][] = [['aucune', 'Aucune douleur', 'corps'], ['genou', 'Genou', 'douleur-genou'], ['dos', 'Bas du dos', 'douleur-dos'], ['epaule', 'Épaule', 'zone-epaules']];
const PAIN_OPTS = [['genou', 'Genou'], ['dos', 'Bas du dos'], ['epaule', 'Épaule']] as [Pain, string][];
const ZONE_OPTS = Object.entries(ZONE_LABEL) as [Zone, string][];

/** Formulaire court : sert dans les Réglages pour corriger le profil. */
export function ProfileForm({ initial, submitLabel, onSave }: { initial: Profile; submitLabel: string; onSave(p: Profile): void }) {
  const [p, setP] = useState(initial);
  const up = <K extends keyof Profile>(k: K, v: Profile[K]) => setP(o => ({ ...o, [k]: v }));
  return (
    <form className="form" onSubmit={e => {
      e.preventDefault();
      const f = new FormData(e.currentTarget), g = (k: string) => String(f.get(k) ?? '');
      onSave({ ...p, name: p.name.trim() || 'Moi', age: num(g('age'), 14, 90, p.age), heightCm: num(g('height'), 130, 220, p.heightCm), weightKg: num(g('weight'), 35, 250, p.weightKg) });
    }}>
      <label>Ton prénom<input value={p.name} onChange={e => up('name', e.target.value)} placeholder="Prénom" maxLength={30} /></label>
      <label>Tu es<Choice value={p.sex} options={[['homme', 'Un homme'], ['femme', 'Une femme']]} onChange={v => up('sex', v)} /></label>
      <div className="row3">
        <label>Âge<input name="age" inputMode="numeric" defaultValue={p.age} /></label>
        <label>Taille (cm)<input name="height" inputMode="numeric" defaultValue={p.heightCm} /></label>
        <label>Poids (kg)<input name="weight" inputMode="decimal" defaultValue={p.weightKg} /></label>
      </div>
      <label>Ton niveau en salle<Choice value={p.level} options={[['debutant', 'Je débute'], ['intermediaire', 'Plus de 6 mois']]} onChange={v => up('level', v)} /></label>
      <label>Ton but<Choice value={p.goal} options={goalRows(p.sex).map(r => [r.value, r.title])} onChange={v => up('goal', v)} /></label>
      <label>Le corps que tu veux</label><StylePicker sex={p.sex} value={p.style} onChange={v => up('style', v)} />
      <label>Zones que tu trouves en retard (2 au plus)</label><ZoneCards value={p.weakZones} max={2} onChange={v => up('weakZones', v)} />
      <label>Une douleur en ce moment ?<Multi value={p.pains.filter(x => x !== 'aucune')} options={PAIN_OPTS} onChange={v => up('pains', v)} /></label>
      <label>Ton alimentation<Choice value={p.diet} options={DIET_ROWS.map(r => [r.value, r.title])} onChange={v => up('diet', v)} /></label>
      <label>Ta cuisine<Choice value={p.cuisine ?? 'mixte'} options={CUISINE_ROWS.map(r => [r.value, r.title])} onChange={v => up('cuisine', v)} /></label>
      <button className="primary" type="submit">{submitLabel}</button>
    </form>
  );
}

const STEPS = 9;
export function Onboarding({ onDone, onRestored }: { onDone(p: Profile): void; onRestored(): void }) {
  const [step, setStep] = useState(0), [msg, setMsg] = useState('');
  const [p, setP] = useState(emptyProfile);
  const [nums, setNums] = useState({ age: '', height: '', weight: '' });
  const up = <K extends keyof Profile>(k: K, v: Profile[K]) => setP(o => ({ ...o, [k]: v }));
  async function restore(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]; e.target.value = ''; if (!f) return;
    try { await db.importAll(await f.text()); onRestored(); } catch (err: any) { setMsg(err.message ?? 'Fichier invalide.'); }
  }
  const finish = () => onDone({ ...p, name: p.name.trim() || 'Moi', age: num(nums.age, 14, 90, p.age), heightCm: num(nums.height, 130, 220, p.heightCm), weightKg: num(nums.weight, 35, 250, p.weightKg) });
  const next = () => { if (step === STEPS) finish(); else { setStep(step + 1); scrollTo(0, 0); } };

  if (step === 0) return (
    <div className="welcome">
      <img className="welcome-bg" src={img('hero')} alt="" onError={e => { e.currentTarget.style.display = 'none'; }} />
      <div className="welcome-in">
        <h1>Ton programme de salle, fait pour toi</h1>
        <ul className="welcome-list"><li>3 séances par semaine, chaque mouvement montré en 3D</li><li>Le poids à mettre, calculé à chaque séance</li><li>Tes repas camerounais et européens, en photos</li></ul>
        <button className="primary wz-next" onClick={next}>Commencer</button>
        <p className="welcome-note">Gratuit. Tes réponses restent dans ce téléphone.</p>
        <p className="welcome-note">Tu as déjà une sauvegarde ? <label className="linklike">Restaure-la ici<input type="file" accept="application/json,.json" hidden onChange={restore} /></label></p>
        {accounts.list().length > 1 && <p className="welcome-note"><button type="button" className="linklike" onClick={() => { accounts.remove(accounts.current()); location.reload(); }}>Annuler et revenir à l'autre compte</button></p>}
        {msg && <p className="warn center">{msg}</p>}
      </div>
    </div>
  );

  const Q: Record<number, [string, string?]> = {
    1: ['Comment tu t\'appelles ?'],
    2: ['Ton âge, ta taille, ton poids', 'Ces chiffres servent à calculer tes calories et tes protéines.'],
    3: ['Ton niveau en salle'],
    4: ['Quel est ton but ?'],
    5: ['Le corps que tu veux', 'Le programme ajoute du travail sur les zones de ce physique.'],
    6: ['Des zones en retard ?', 'Choisis 2 zones au plus. Tu peux passer cette question.'],
    7: ['Tu as une douleur ?', 'Le programme remplace les exercices qui gênent cette zone.'],
    8: ['Comment tu manges ?', 'Tes repas et ta liste de courses suivent ce choix.'],
    9: ['Ta cuisine préférée', 'Les repas proposés et les photos suivent ce choix.'],
  };
  return (<SexContext.Provider value={p.sex}>
    <div className="wz">
      <div className="wz-top">
        <button type="button" className="wz-back" aria-label="Question précédente" onClick={() => setStep(step - 1)}>‹</button>
        <div className="wz-bar" role="progressbar" aria-label="Avancement du questionnaire" aria-valuemin={0} aria-valuemax={STEPS} aria-valuenow={step}><i style={{ width: `${(100 * step) / STEPS}%` }} /></div>
        <span className="wz-count">{step} sur {STEPS}</span>
      </div>
      <div className="wz-body" key={step}>
        <h1>{Q[step][0]}</h1>{Q[step][1] && <p className="mute">{Q[step][1]}</p>}
        {step === 1 && <div className="form">
          <label>Ton prénom<input value={p.name} onChange={e => up('name', e.target.value)} placeholder="Prénom" maxLength={30} autoComplete="given-name" /></label>
          <label>Tu es</label><PhotoRows tall value={p.sex} rows={[{ value: 'homme', title: 'Un homme', img: 'genre-homme' }, { value: 'femme', title: 'Une femme', img: 'genre-femme' }]} onChange={v => setP(o => ({ ...o, sex: v, goal: v === 'homme' && o.goal === 'galbe' ? 'muscle' : v === 'femme' && o.sex !== 'femme' && o.goal === 'muscle' ? 'galbe' : o.goal }))} /></div>}
        {step === 2 && <div className="form big-nums">
          <label>Âge<span><input inputMode="numeric" value={nums.age} placeholder={String(p.age)} onChange={e => setNums({ ...nums, age: e.target.value })} /><em>ans</em></span></label>
          <label>Taille<span><input inputMode="numeric" value={nums.height} placeholder={String(p.heightCm)} onChange={e => setNums({ ...nums, height: e.target.value })} /><em>cm</em></span></label>
          <label>Poids<span><input inputMode="decimal" value={nums.weight} placeholder={String(p.weightKg)} onChange={e => setNums({ ...nums, weight: e.target.value })} /><em>kg</em></span></label></div>}
        {step === 3 && <PhotoRows tall value={p.level} rows={LEVEL_ROWS} onChange={v => up('level', v)} />}
        {step === 4 && <PhotoRows tall value={p.goal} rows={goalRows(p.sex)} onChange={v => up('goal', v)} />}
        {step === 5 && <StylePicker sex={p.sex} value={p.style} onChange={v => up('style', v)} />}
        {step === 6 && <ZoneCards value={p.weakZones} max={2} onChange={v => up('weakZones', v)} />}
        {step === 7 && <MapCards value={p.pains.filter(x => x !== 'aucune').length ? p.pains.filter(x => x !== 'aucune') : ['aucune' as Pain]} options={PAIN_CARDS} onChange={v => up('pains', v.at(-1) === 'aucune' ? [] : v.filter(x => x !== 'aucune'))} />}
        {step === 8 && <PhotoRows value={p.diet} rows={DIET_ROWS} onChange={v => up('diet', v)} />}
        {step === 9 && <PhotoRows tall value={p.cuisine ?? 'mixte'} rows={CUISINE_ROWS} onChange={v => up('cuisine', v)} />}
      </div>
      <div className="wz-foot">
        <button className="primary wz-next" disabled={step === 2 && !(nums.age && nums.height && nums.weight)} onClick={next}>{step === STEPS ? 'Créer mon programme' : step === 6 && !p.weakZones.length ? 'Aucune, continuer' : 'Continuer'}</button>
      </div>
    </div></SexContext.Provider>
  );
}
