import { GOOD_IDS, HAND_LIMIT, goodInfo, type GoodId } from './data';
import { kvDel, kvGet, kvSet } from './db';
import {
  applyAction, newGame, nextRound, validate,
  type Action, type Game, type PlayerIdx, type TurnEvent,
} from './engine';
import { randomSeed } from './rng';

export type Screen = 'install' | 'menu' | 'newgame' | 'game' | 'rules' | 'stats' | 'pause';
export type Phase = 'handoff' | 'play' | 'roundEnd' | 'gameEnd';

export interface Sel { market: number[]; hand: number[]; herd: number }
export interface MatchRecord { t: number; names: [string, string]; seals: [number, number]; winner: 0 | 1 }
export interface Settings { names: [string, string]; installDismissed: boolean }

export interface Session {
  game: Game;
  phase: Phase;
  /** descrição pública da última jogada */
  lastLog: string | null;
  /** posições do mercado que mudaram desde a última vez que este jogador viu a mesa */
  fresh: number[];
}

export interface App {
  ready: boolean;
  screen: Screen;
  backTo: Screen;
  session: Session | null;
  settings: Settings;
  matches: MatchRecord[];
  sel: Sel;
  error: string | null;
  canInstall: boolean;
  installed: boolean;
  iosHint: boolean;
  confirmReset: boolean;
}

export const emptySel = (): Sel => ({ market: [], hand: [], herd: 0 });

export const app: App = {
  ready: false,
  screen: 'menu',
  backTo: 'menu',
  session: null,
  settings: { names: ['Jogador 1', 'Jogador 2'], installDismissed: false },
  matches: [],
  sel: emptySel(),
  error: null,
  canInstall: false,
  installed: false,
  iosHint: false,
  confirmReset: false,
};

let rerender: () => void = () => {};
export function onChange(fn: () => void): void { rerender = fn; }

/* ---------- persistência ---------- */
function persist(): void {
  if (app.session) void kvSet('session', app.session);
  else void kvDel('session');
}
function persistSettings(): void { void kvSet('settings', app.settings); }

export async function loadAll(): Promise<void> {
  const [s, st, m] = await Promise.all([
    kvGet<Session>('session'), kvGet<Settings>('settings'), kvGet<MatchRecord[]>('matches'),
  ]);
  if (st) app.settings = { ...app.settings, ...st };
  if (m) app.matches = m;
  if (s && s.game) {
    // nunca restaura direto em "play": a mão estaria exposta a quem pegou o aparelho
    if (s.phase === 'play') s.phase = 'handoff';
    app.session = s;
  }
  const standalone = isStandalone();
  app.installed = standalone;
  app.screen = !standalone && !app.settings.installDismissed ? 'install' : app.session ? 'game' : 'menu';
  app.ready = true;
}

export function isStandalone(): boolean {
  const nav = navigator as Navigator & { standalone?: boolean };
  return window.matchMedia('(display-mode: standalone)').matches || nav.standalone === true;
}

/* ---------- ações de UI ---------- */
export function go(screen: Screen): void {
  app.screen = screen;
  app.error = null;
  app.confirmReset = false;
  rerender();
}

export function setName(i: 0 | 1, v: string): void {
  app.settings.names[i] = v;
}

export function startNewGame(): void {
  const clean = (v: string, d: string) => v.trim().slice(0, 16) || d;
  const n0 = clean(app.settings.names[0], 'Jogador 1');
  let n1 = clean(app.settings.names[1], 'Jogador 2');
  if (n1.toLowerCase() === n0.toLowerCase()) n1 = `${n1} (2)`;
  app.settings.names = [n0, n1];
  persistSettings();
  const seed = randomSeed();
  const starter: PlayerIdx = (seed & 1) as PlayerIdx;
  const game = newGame([n0, n1], seed, starter);
  app.session = {
    game, phase: 'handoff', fresh: [],
    lastLog: `Rodada 1 — ${game.names[starter]} começa (sorteio).`,
  };
  app.sel = emptySel();
  app.screen = 'game';
  app.confirmReset = false;
  persist();
  rerender();
}

export function resume(): void {
  if (!app.session) return;
  app.screen = 'game';
  app.sel = emptySel();
  rerender();
}

export function reveal(): void {
  const s = app.session;
  if (!s) return;
  s.phase = 'play';
  app.sel = emptySel();
  app.error = null;
  persist();
  rerender();
}

export function dismissInstall(): void {
  app.settings.installDismissed = true;
  persistSettings();
  go('menu');
}

/* ---------- seleção ---------- */
export function currentHand(): GoodId[] {
  const g = app.session?.game;
  return g ? g.round.players[g.round.turn].hand : [];
}

export function tapMarket(i: number): void {
  const g = app.session?.game;
  if (!g || app.session?.phase !== 'play') return;
  const c = g.round.market[i];
  if (c === undefined) return;
  const sel = app.sel;
  app.error = null;
  if (c === 'camel') {
    const camelIdx = g.round.market.map((x, k) => (x === 'camel' ? k : -1)).filter((k) => k >= 0);
    const active = sel.market.length > 0 && sel.market.every((k) => g.round.market[k] === 'camel');
    app.sel = active ? emptySel() : { market: camelIdx, hand: [], herd: 0 };
  } else {
    let market = sel.market.filter((k) => g.round.market[k] !== 'camel');
    market = market.includes(i) ? market.filter((k) => k !== i) : [...market, i];
    app.sel = { market, hand: sel.hand, herd: market.length ? sel.herd : 0 };
  }
  rerender();
}

export function tapHand(i: number): void {
  const g = app.session?.game;
  if (!g || app.session?.phase !== 'play') return;
  const hand = currentHand();
  const card = hand[i];
  if (card === undefined) return;
  const sel = app.sel;
  app.error = null;
  let market = sel.market;
  if (market.some((k) => g.round.market[k] === 'camel')) market = [];
  let handSel = sel.hand.includes(i) ? sel.hand.filter((k) => k !== i) : [...sel.hand, i];
  if (market.length === 0) {
    // modo venda: um tipo só
    handSel = handSel.filter((k) => hand[k] === card);
  }
  app.sel = { market, hand: handSel, herd: market.length ? sel.herd : 0 };
  rerender();
}

export function stepHerd(delta: number): void {
  const g = app.session?.game;
  if (!g) return;
  const me = g.round.players[g.round.turn];
  app.sel = { ...app.sel, herd: Math.max(0, Math.min(me.herd, app.sel.herd + delta)) };
  app.error = null;
  rerender();
}

export function clearSel(): void {
  app.sel = emptySel();
  app.error = null;
  rerender();
}

/* ---------- derivação da ação a partir da seleção ---------- */
export interface Derived {
  action: Action | null;
  label: string;
  hint: string;
  tone: 'info' | 'bad' | 'ok';
}

const pl = (n: number, a: string, b: string) => `${n} ${n === 1 ? a : b}`;

export function derive(): Derived {
  const s = app.session;
  if (!s) return { action: null, label: '', hint: '', tone: 'info' };
  const g = s.game;
  const r = g.round;
  const me = r.players[r.turn];
  const hand = me.hand;
  const sel = app.sel;
  const mk = sel.market.map((k) => r.market[k]);
  const idle: Derived = {
    action: null, label: 'Escolha uma ação', tone: 'info',
    hint: 'Toque no mercado para pegar/trocar, ou nas suas cartas para vender.',
  };

  if (mk.length === 0 && sel.hand.length === 0) return idle;

  // camelos
  if (mk.length > 0 && mk.every((c) => c === 'camel')) {
    const action: Action = { type: 'camels' };
    return { action, label: `Pegar ${pl(mk.length, 'camelo', 'camelos')}`, hint: 'Todos os camelos do mercado vão para o seu rebanho.', tone: 'ok' };
  }

  // venda
  if (mk.length === 0) {
    const good = hand[sel.hand[0] as number] as GoodId;
    const count = sel.hand.length;
    const info = goodInfo(good);
    const action: Action = { type: 'sell', good, count };
    const err = validate(g, action);
    if (err) return { action: null, label: `Vender ${count} ${info.name}`, hint: err, tone: 'bad' };
    const left = r.piles[good].length;
    const extra = left < count ? ` (só restam ${pl(left, 'ficha', 'fichas')})` : '';
    const bonus = count >= 3 ? ` + bônus de ${count >= 5 ? '5+' : count}` : '';
    return { action, label: `Vender ${count} ${info.name}`, hint: `Receba ${pl(Math.min(left, count), 'ficha', 'fichas')}${bonus}${extra}.`, tone: 'ok' };
  }

  // pegar 1
  const giveHand = sel.hand.map((k) => hand[k] as GoodId);
  const give = giveHand.length + sel.herd;
  if (mk.length === 1 && give === 0) {
    const action: Action = { type: 'take', index: sel.market[0] as number };
    const err = validate(g, action);
    const name = goodInfo(mk[0] as GoodId).name;
    if (err) return { action: null, label: `Pegar ${name}`, hint: err, tone: 'bad' };
    return { action, label: `Pegar ${name}`, hint: `Mão: ${hand.length + 1}/${HAND_LIMIT} cartas.`, tone: 'ok' };
  }

  // troca
  const need = mk.length;
  const action: Action = { type: 'exchange', take: sel.market.slice(), giveHand, giveCamels: sel.herd };
  if (need < 2) {
    return { action: null, label: 'Trocar', hint: 'Trocar exige pelo menos 2 cartas do mercado — ou desmarque as suas para pegar 1.', tone: 'bad' };
  }
  if (give < need) {
    return { action: null, label: `Trocar ${need} por ${need}`, hint: `Escolha mais ${pl(need - give, 'carta', 'cartas')} para devolver (mão ou camelos).`, tone: 'info' };
  }
  const err = validate(g, action);
  if (err) return { action: null, label: `Trocar ${need} por ${need}`, hint: err, tone: 'bad' };
  return { action, label: `Trocar ${need} por ${need}`, hint: 'Confirme a troca com o mercado.', tone: 'ok' };
}

/* ---------- texto público da jogada ---------- */
const names = (g: Game, p: PlayerIdx) => g.names[p];
const list = (cards: string[]) => {
  const m = new Map<string, number>();
  cards.forEach((c) => m.set(c, (m.get(c) ?? 0) + 1));
  return [...m.entries()].map(([c, k]) => `${k > 1 ? `${k}× ` : ''}${c === 'camel' ? 'Camelo' : goodInfo(c as GoodId).name}`).join(', ');
};
export function describeEvent(g: Game, e: TurnEvent): string {
  const who = names(g, e.player);
  switch (e.kind) {
    case 'take': return `${who} pegou 1 ${list(e.taken ?? [])}.`;
    case 'camels': return `${who} pegou ${pl(e.count ?? 0, 'camelo', 'camelos')}.`;
    case 'exchange': return `${who} trocou ${list(e.given ?? [])} por ${list(e.taken ?? [])}.`;
    case 'sell': {
      const b = e.gotBonus ? ` e uma ficha de bônus (${e.gotBonus === 5 ? '5+' : e.gotBonus})` : '';
      return `${who} vendeu ${list(Array(e.count ?? 0).fill(e.good))} e ganhou ${pl(e.tokens ?? 0, 'ficha', 'fichas')}${b}.`;
    }
  }
}

/* ---------- jogar ---------- */
export function confirmAction(): void {
  const s = app.session;
  if (!s || s.phase !== 'play') return;
  const d = derive();
  if (!d.action) { app.error = d.hint; rerender(); return; }
  const before = s.game.round.market.slice();
  const res = applyAction(s.game, d.action);
  if (!res.ok) { app.error = res.error; rerender(); return; }
  const g = res.game;
  const log = describeEvent(g, res.event);
  s.game = g;
  s.fresh = g.round.market.map((c, i) => (before[i] !== c ? i : -1)).filter((i) => i >= 0);
  s.lastLog = log;
  app.sel = emptySel();
  app.error = null;
  if (g.round.over) {
    s.phase = g.winner !== null ? 'gameEnd' : 'roundEnd';
    if (g.winner !== null) recordMatch(g);
  } else {
    s.phase = 'handoff';
  }
  persist();
  rerender();
}

function recordMatch(g: Game): void {
  if (g.winner === null) return;
  app.matches = [{ t: Date.now(), names: g.names, seals: g.seals, winner: g.winner }, ...app.matches].slice(0, 50);
  void kvSet('matches', app.matches);
}

export function continueAfterRound(): void {
  const s = app.session;
  if (!s) return;
  if (s.phase === 'roundEnd') {
    const g = nextRound(s.game);
    s.game = g;
    s.phase = 'handoff';
    s.fresh = [];
    s.lastLog = `Rodada ${g.roundNo} — ${g.names[g.round.starter]} começa.`;
    app.sel = emptySel();
    persist();
    rerender();
  }
}

export function finishGame(): void {
  app.session = null;
  persist();
  go('menu');
}

export function resetStats(): void {
  app.matches = [];
  void kvDel('matches');
  rerender();
}

export function askReset(): void {
  app.confirmReset = true;
  rerender();
}

export function abandonGame(): void {
  app.session = null;
  persist();
  go('menu');
}

export const GOOD_ORDER = GOOD_IDS;
