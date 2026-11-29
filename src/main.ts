import './style.css';
import { sprite } from './art';
import {
  abandonGame, app, askReset, clearSel, confirmAction, continueAfterRound, dismissInstall, finishGame,
  go, loadAll, onChange, resetStats, resume, reveal, setName, startNewGame, stepHerd, tapHand, tapMarket,
} from './app';
import { view } from './views';

interface InstallPromptEvent extends Event {
  prompt(): Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

const root = document.getElementById('app') as HTMLElement;
document.getElementById('sprite')!.innerHTML = sprite();

let last = '';
let deferred: InstallPromptEvent | null = null;

/** render idempotente: mesmo estado ⇒ mesmo HTML ⇒ DOM intocado. */
export function render(): void {
  const html = view(app);
  if (html === last) return;
  last = html;
  const scroller = root.querySelector<HTMLElement>('.scroll');
  const st = scroller ? scroller.scrollTop : 0;
  root.innerHTML = html;
  const again = root.querySelector<HTMLElement>('.scroll');
  if (again && st) again.scrollTop = st;
}
onChange(render);

/* ---------- eventos (delegação) ---------- */
root.addEventListener('click', (e) => {
  const el = (e.target as Element).closest<HTMLElement>('[data-act]');
  if (!el || (el as HTMLButtonElement).disabled) return;
  const i = Number(el.dataset.i ?? -1);
  switch (el.dataset.act) {
    case 'mkt': return tapMarket(i);
    case 'hand': return tapHand(i);
    case 'confirm': return confirmAction();
    case 'clear': return clearSel();
    case 'herd+': return stepHerd(1);
    case 'herd-': return stepHerd(-1);
    case 'reveal': return reveal();
    case 'next-round': return continueAfterRound();
    case 'finish': return finishGame();
    case 'newgame': return go('newgame');
    case 'start': return startNewGame();
    case 'resume': return resume();
    case 'menu': return go('menu');
    case 'pause': return go('pause');
    case 'stats': return go('stats');
    case 'rules': app.backTo = 'menu'; return go('rules');
    case 'rules-from-game': app.backTo = app.screen === 'pause' ? 'pause' : 'game'; return go('rules');
    case 'back': return go(app.backTo);
    case 'skip-install': return dismissInstall();
    case 'install-screen': return go('install');
    case 'install': return void doInstall();
    case 'reset-stats': if (app.confirmReset) { app.confirmReset = false; resetStats(); } else askReset(); return;
    case 'abandon': if (app.confirmReset) abandonGame(); else askReset(); return;
  }
});

// campos de texto: atualiza o estado sem re-render (preserva foco/teclado)
root.addEventListener('input', (e) => {
  const t = e.target as HTMLInputElement;
  if (t.dataset.name === '0' || t.dataset.name === '1') setName(Number(t.dataset.name) as 0 | 1, t.value);
});
root.addEventListener('keydown', (e) => {
  const t = e.target as HTMLInputElement;
  if (e.key === 'Enter' && t.dataset.name !== undefined) {
    e.preventDefault();
    if (t.dataset.name === '0') root.querySelector<HTMLInputElement>('#n1')?.focus();
    else startNewGame();
  }
});

/* ---------- instalação ---------- */
async function doInstall(): Promise<void> {
  if (!deferred) return;
  await deferred.prompt();
  const { outcome } = await deferred.userChoice;
  deferred = null;
  app.canInstall = false;
  if (outcome === 'accepted') app.installed = true;
  go(outcome === 'accepted' ? 'menu' : 'install');
}
window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferred = e as InstallPromptEvent;
  app.canInstall = true;
  render();
});
window.addEventListener('appinstalled', () => {
  app.installed = true;
  app.canInstall = false;
  deferred = null;
  if (app.screen === 'install') go('menu'); else render();
  void navigator.storage?.persist?.();
});

/* ---------- boot ---------- */
const ua = navigator.userAgent;
app.iosHint = /iPad|iPhone|iPod/.test(ua) || (ua.includes('Mac') && navigator.maxTouchPoints > 1);
render();
void loadAll().then(() => {
  render();
  document.documentElement.classList.add('ready');
});

if ('serviceWorker' in navigator && import.meta.env.PROD) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js', { scope: './' }).catch(() => { /* offline-first é opcional em dev */ });
  });
}
