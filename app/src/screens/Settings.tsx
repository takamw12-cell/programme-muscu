import { useState } from 'react';
import { accounts, db, type Profile } from '../store/db';
import { ProfileForm } from './Onboarding';

export function Settings({ profile, onProfile, reload, logCount }: { profile: Profile; onProfile(p: Profile): void; reload(): Promise<void>; logCount: number }) {
  const [msg, setMsg] = useState('');
  async function exportFile() {
    const blob = new Blob([await db.exportAll()], { type: 'application/json' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `programme-sport-${new Date().toISOString().slice(0, 10)}.json`; a.click(); localStorage.setItem('lastBackup', String(Date.now()));
    setMsg('Sauvegarde téléchargée. Garde ce fichier.');
  }
  async function importFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0]; e.target.value = ''; if (!f) return;
    try { await db.importAll(await f.text()); await reload(); setMsg('Sauvegarde restaurée.'); } catch (err: any) { setMsg(err.message ?? 'Fichier invalide.'); }
  }
  return (
    <div className="pad">
      <div className="hero"><h1>Réglages</h1><p className="mute">{logCount} séance{logCount > 1 ? 's' : ''} enregistrée{logCount > 1 ? 's' : ''}</p></div>
      <div className="card"><h2>Installer l'application</h2>
        <p>iPhone : bouton Partager, puis « Sur l'écran d'accueil ». Android : menu ⋮, puis « Installer l'application ».</p>
        <p className="tag">Installe-la. Sans cela, le téléphone peut effacer tes séances.</p></div>
      <div className="card"><h2>Sauvegarde</h2>
        <p>Tes données restent dans ce téléphone. Fais une sauvegarde une fois par mois, et avant de changer de téléphone. La sauvegarde garde ton profil, tes séances et tes mesures, sans les photos.</p>
        <div className="btn-row"><button onClick={exportFile}>Sauvegarder</button><label className="btn">Restaurer<input type="file" accept="application/json,.json" hidden onChange={importFile} /></label></div>
        {msg && <p className="hint">{msg}</p>}</div>
      <div className="card"><h2>Comptes sur ce téléphone</h2>
        <p className="tag">Chaque personne a son programme, ses poids et ses repas. Le plus simple : chacun installe l'application sur son téléphone.</p>
        <div className="accts">{accounts.list().map(a => <button key={a.id} type="button" className={'acct' + (a.id === accounts.current() ? ' on' : '')} aria-pressed={a.id === accounts.current()} onClick={() => { if (a.id !== accounts.current()) { accounts.switchTo(a.id); location.reload(); } }}><i aria-hidden>{(a.name || '?').slice(0, 1).toUpperCase()}</i><b>{a.name}</b>{a.id === accounts.current() && <span>ouvert</span>}</button>)}</div>
        <button className="ghost" onClick={() => { accounts.add(); location.reload(); }}>+ Ajouter une personne</button></div>
      <details className="card"><summary><h2>Mon profil</h2></summary><ProfileForm key={profile.createdAt + profile.name} initial={profile} submitLabel="Enregistrer" onSave={p => { onProfile(p); setMsg('Profil enregistré.'); }} /></details>
      <button className="danger" onClick={async () => { if (confirm(`Effacer le compte de ${profile.name} : profil, séances et photos ?`)) { await db.wipe(); if (accounts.list().length > 1) { accounts.remove(accounts.current()); location.reload(); } else await reload(); } }}>Effacer ce compte</button>
      <p className="tag center"><a className="linklike" href="./img/CREDITS.md" target="_blank" rel="noreferrer">Crédits des photos</a></p>
      <p className="tag center">Corps en 3D : Z-Anatomy (G. Kervyn, M. Zielinski), CC BY-SA 4.0, d'après BodyParts3D © DBCLS, CC BY-SA 2.1 JP. Modèle simplifié et animé pour cette application.</p>
      <p className="tag center">Cartes du corps : react-native-body-highlighter, © H. Elabbassi, licence MIT.</p>
      <p className="tag center">Programme fondé sur les recommandations de l'ACSM, de l'ISSN et de l'OMS. Ce n'est pas un avis médical.</p>
    </div>
  );
}
