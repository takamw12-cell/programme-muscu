import { createRoot } from 'react-dom/client';
import App from './App';
import '@fontsource-variable/archivo/wdth.css';
import './styles.css';

// Nouvelle version : le cache hors ligne est remplacé pendant que l'ancienne page tourne encore.
// Sans rechargement, l'ancienne page demande des fichiers qui n'existent plus (modèle 3D introuvable).
if ('serviceWorker' in navigator) {
  const had = !!navigator.serviceWorker.controller; let done = false;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (had && !done) { done = true; location.reload(); } });
}

async function start() {
  if (import.meta.env.DEV && new URLSearchParams(location.search).has('seed')) await (await import('./dev-seed')).seed();
  createRoot(document.getElementById('root')!).render(<App />);
}
start();
