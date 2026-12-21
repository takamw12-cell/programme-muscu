import { useState } from 'react';
import { AFRO_TIPS, FOODS, FOODS_AFRO, RULES, sampleDays } from '../data/foods';
import { targets } from '../logic/nutrition';
import { complements } from '../logic/complements';
import type { Profile } from '../store/db';
import { img } from './Onboarding';

const COMP_ICON: Record<string, string> = {
  creatine: 'M9 3h6M10 3v5l-5 9a3 3 0 0 0 2.6 4.500h8.800A3 3 0 0 0 19 17l-5-9V3M8 14h8', proteine: 'M8 3h8l1 4H7zM7 7l-1 13a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1L17 7M10 12h4',
  eau: 'M12 3c3 4 6 7 6 11a6 6 0 0 1-12 0c0-4 3-7 6-11z', cafe: 'M5 9h11v6a4 4 0 0 1-4 4H9a4 4 0 0 1-4-4zM16 10h2a2 2 0 0 1 0 5h-2M8 3v3M12 3v3', apres: 'M8 3h8v4l2 3v10a1 1 0 0 1-1 1H7a1 1 0 0 1-1-1V10l2-3zM6 13h12',
};
const hide = (e: React.SyntheticEvent<HTMLImageElement>) => { e.currentTarget.style.visibility = 'hidden'; };

export function Food({ profile }: { profile: Profile }) {
  const t = targets(profile), cuisine = profile.cuisine ?? 'mixte', days = sampleDays(profile.diet, cuisine);
  const ok = (l: typeof FOODS) => l.filter(f => !f.hide?.includes(profile.diet));
  const groups: [string, typeof FOODS][] = [
    ['Cuisine camerounaise', cuisine === 'europe' ? [] : ok(FOODS_AFRO)],
    ['Protéines', ok(FOODS.slice(0, 14))], ['Féculents, fruits et légumes', ok(FOODS.slice(14, 21))], ['Bons gras', ok(FOODS.slice(21))]];
  const [day, setDay] = useState(0);
  const d = days[Math.min(day, days.length - 1)], total = d.meals.reduce((a, m) => a + m.protein, 0);
  return (
    <div className="pad">
      <div className="hero"><h1>Manger</h1><p className="mute">Calculé pour {profile.weightKg} kg</p></div>
      <div className="stats">
        <div className="stat"><b>{t.kcal}</b><span>kcal par jour</span></div>
        <div className="stat"><b>{t.proteinG[0]}–{t.proteinG[1]}<small> g</small></b><span>protéines par jour</span></div>
      </div>
      <p>{t.note}</p>
      <p className="tag">Entretien estimé : {t.maintenance} kcal. C'est une estimation. Pèse-toi une fois par semaine, le matin, et ajuste de 150 kcal si ton poids ne suit pas.</p>

      <h2 className="sec">Tes repas</h2>
      <div className="seg" role="tablist">{days.map((x, i) => <button key={x.title} role="tab" aria-selected={i === day} aria-label={x.title} className={i === day ? 'on' : ''} onClick={() => setDay(i)}>{days.length > 3 ? 'J' + (i + 1) : x.title}</button>)}</div>
      <div className="meals">{d.meals.map(m => (
        <article className="meal" key={m.name}>
          <img src={img(m.img)} alt="" loading="lazy" onError={hide} />
          <div><span className="meal-when">{m.name}</span><p>{m.items}</p><span className="pchip">≈ {m.protein} g de protéines</span></div>
        </article>))}</div>
      <p className="tag">{d.title} : environ {total} g de protéines. Ajuste les quantités de riz, de pâtes et de flocons pour atteindre tes calories. Garde les protéines. Les photos montrent des plats proches.</p>

      {cuisine !== 'europe' && <><h2 className="sec">Manger camerounais et rester sec</h2>
        <div className="tiles">{AFRO_TIPS.map(t => <div className="tile" key={t.title}><img src={img(t.img)} alt="" loading="lazy" onError={hide} /><b>{t.title}</b><span>{t.text}</span></div>)}</div></>}

      <h2 className="sec">Ta liste de courses</h2>
      {groups.map(([title, list], gi) => list.length > 0 && (
        <details className="foods" key={title} open={gi === 0}>
          <summary><h3>{title}</h3><span className="fcount">{list.length} produits</span></summary>
          <div className="food head"><span>Protéines pour 100 g</span></div>
          {list.map(f => (
            <div className="food" key={f.de}>
              <img src={img(f.img)} alt="" loading="lazy" onError={hide} />
              <div><b>{f.de}</b><small>{f.fr}{f.note && profile.diet === 'halal' ? `. ${f.note}` : ''}</small></div>
              <span>{f.protein}</span>
            </div>))}
        </details>))}
      <p className="tag">Les noms en gras sont ceux des étiquettes en magasin. Valeurs moyennes.</p>

      <h2 className="sec">Compléments et boissons</h2>
      <p className="tag">Dosés pour tes {String(profile.weightKg).replace('.', ',')} kg et ton but. Aucun n'est obligatoire : les repas passent d'abord.</p>
      <div className="comps">{complements(profile).map(c => <details className="comp" key={c.id}><summary><span className={'comp-ic ' + c.id} aria-hidden><svg viewBox="0 0 24 24"><path d={COMP_ICON[c.id]} /></svg></span><b>{c.title}<small>{c.dose}</small></b>{c.optional && <span className="pchip blue">Option</span>}</summary><p>{c.text}</p><p className="tag">Quand : {c.when}</p>{c.caution && <p className="hint baisser">{c.caution}</p>}</details>)}</div>

      <h2 className="sec">Les 4 règles</h2>
      <div className="tiles">{RULES.map(t => <div className="tile icon" key={t.title}><svg viewBox="0 0 24 24" aria-hidden><path d={t.icon} /></svg><b>{t.title}</b><span>{t.text}</span></div>)}</div>
      <p className="tag">Créatine (option) : 3 à 5 g par jour, tous les jours. Demande l'avis d'un médecin si tu as un problème de santé.</p>
    </div>
  );
}
