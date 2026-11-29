import {
  BONUS, CAMELS, GOODS, GOOD_IDS, HAND_LIMIT, MARKET_SIZE, SEALS_TO_WIN,
  goodInfo, isGood,
  type BonusKind, type Card, type GoodId,
} from './data';
import { mulberry32, shuffle } from './rng';

export type PlayerIdx = 0 | 1;

export interface Player {
  hand: GoodId[];
  herd: number;
  /** valores das fichas de mercadoria conquistadas */
  goods: number[];
  /** valores (secretos) das fichas de bônus conquistadas */
  bonus: number[];
}

export interface Round {
  deck: Card[];
  discard: Card[];
  market: Card[];
  piles: Record<GoodId, number[]>;
  bonus: Record<BonusKind, number[]>;
  players: [Player, Player];
  turn: PlayerIdx;
  starter: PlayerIdx;
  over: boolean;
  endReason: 'piles' | 'deck' | null;
  result: RoundResult | null;
  turnNo: number;
}

export interface RoundResult {
  scores: [number, number];
  goodsTotals: [number, number];
  bonusTotals: [number, number];
  bonusCounts: [number, number];
  goodsCounts: [number, number];
  camels: [number, number];
  camelToken: PlayerIdx | null;
  winner: PlayerIdx | null;
  /** como o vencedor foi decidido */
  decidedBy: 'rupias' | 'bonus' | 'fichas' | 'empate';
  reason: 'piles' | 'deck';
}

export interface Game {
  seed: number;
  names: [string, string];
  roundNo: number;
  seals: [number, number];
  round: Round;
  history: RoundResult[];
  winner: PlayerIdx | null;
}

export type Action =
  | { type: 'take'; index: number }
  | { type: 'exchange'; take: number[]; giveHand: GoodId[]; giveCamels: number }
  | { type: 'camels' }
  | { type: 'sell'; good: GoodId; count: number };

export interface TurnEvent {
  player: PlayerIdx;
  kind: Action['type'];
  good?: GoodId;
  count?: number;
  /** nº de fichas de mercadoria recebidas */
  tokens?: number;
  gotBonus?: BonusKind | null;
  taken?: Card[];
  given?: Card[];
}

export type ApplyResult =
  | { ok: true; game: Game; event: TurnEvent }
  | { ok: false; error: string };

export const other = (p: PlayerIdx): PlayerIdx => (p === 0 ? 1 : 0);

function emptyPlayer(): Player {
  return { hand: [], herd: 0, goods: [], bonus: [] };
}

export function sortHand(hand: GoodId[]): GoodId[] {
  return hand.slice().sort((a, b) => GOOD_IDS.indexOf(a) - GOOD_IDS.indexOf(b));
}

/** Monta uma rodada nova conforme a seção 6.1 do dossiê. */
export function newRound(seed: number, starter: PlayerIdx): Round {
  const rnd = mulberry32(seed);
  const all: Card[] = [];
  for (const g of GOODS) for (let i = 0; i < g.cards; i++) all.push(g.id);
  for (let i = 0; i < CAMELS.cards; i++) all.push('camel');

  // 1. 3 camelos no mercado; 2. embaralha as 52 restantes
  const camelsIdx: number[] = [];
  all.forEach((c, i) => { if (c === 'camel' && camelsIdx.length < 3) camelsIdx.push(i); });
  const market: Card[] = ['camel', 'camel', 'camel'];
  const rest = shuffle(all.filter((_, i) => !camelsIdx.includes(i)), rnd);

  const players: [Player, Player] = [emptyPlayer(), emptyPlayer()];
  for (let i = 0; i < 5; i++) {
    for (const p of players) {
      const c = rest.pop() as Card;
      if (c === 'camel') p.herd++; else p.hand.push(c);
    }
  }
  while (market.length < MARKET_SIZE) market.push(rest.pop() as Card);
  for (const p of players) p.hand = sortHand(p.hand);

  const piles = {} as Record<GoodId, number[]>;
  for (const g of GOODS) piles[g.id] = g.tokens.slice();
  const bonus: Record<BonusKind, number[]> = {
    3: shuffle(BONUS[3], rnd),
    4: shuffle(BONUS[4], rnd),
    5: shuffle(BONUS[5], rnd),
  };

  return {
    deck: rest, discard: [], market, piles, bonus, players,
    turn: starter, starter, over: false, endReason: null, result: null, turnNo: 0,
  };
}

export function newGame(names: [string, string], seed: number, starter: PlayerIdx = 0): Game {
  return {
    seed, names, roundNo: 1, seals: [0, 0],
    round: newRound(seed, starter), history: [], winner: null,
  };
}

/** Inicia a próxima rodada: quem perdeu a anterior começa; em empate total, alterna. */
export function nextRound(game: Game): Game {
  if (game.winner !== null) return game;
  const last = game.history[game.history.length - 1];
  let starter: PlayerIdx;
  if (last && last.winner !== null) starter = other(last.winner);
  else starter = other(game.round.starter);
  const roundNo = game.roundNo + 1;
  return {
    ...structuredClone(game),
    roundNo,
    round: newRound(game.seed + roundNo * 7919, starter),
  };
}

export function handCount(p: Player, good: GoodId): number {
  let n = 0;
  for (const c of p.hand) if (c === good) n++;
  return n;
}

export function bonusKindFor(count: number): BonusKind | null {
  if (count >= 5) return 5;
  if (count === 4) return 4;
  if (count === 3) return 3;
  return null;
}

export function emptyPileCount(r: Round): number {
  return GOOD_IDS.filter((g) => r.piles[g].length === 0).length;
}

/** Valida uma ação para o jogador da vez. Retorna mensagem de erro ou null. */
export function validate(game: Game, action: Action): string | null {
  const r = game.round;
  if (r.over) return 'A rodada já terminou.';
  const me = r.players[r.turn];

  switch (action.type) {
    case 'take': {
      const c = r.market[action.index];
      if (c === undefined) return 'Carta inválida.';
      if (!isGood(c)) return 'Camelos só podem ser pegos todos de uma vez.';
      if (me.hand.length >= HAND_LIMIT) return `Sua mão já tem ${HAND_LIMIT} cartas.`;
      return null;
    }
    case 'camels': {
      if (!r.market.includes('camel')) return 'Não há camelos no mercado.';
      return null;
    }
    case 'exchange': {
      const idx = [...new Set(action.take)];
      if (idx.length !== action.take.length) return 'Seleção repetida.';
      if (idx.length < 2) return 'Trocar exige pelo menos 2 cartas do mercado.';
      const taken: GoodId[] = [];
      for (const i of idx) {
        const c = r.market[i];
        if (c === undefined) return 'Carta inválida.';
        if (!isGood(c)) return 'Camelos do mercado não entram em trocas.';
        taken.push(c);
      }
      const giveTotal = action.giveHand.length + action.giveCamels;
      if (giveTotal !== idx.length) {
        return `Devolva exatamente ${idx.length} carta(s) (você selecionou ${giveTotal}).`;
      }
      if (action.giveCamels < 0 || action.giveCamels > me.herd) return 'Você não tem tantos camelos.';
      const pool = me.hand.slice();
      for (const g of action.giveHand) {
        const k = pool.indexOf(g);
        if (k < 0) return 'Você não tem essas cartas na mão.';
        pool.splice(k, 1);
      }
      for (const g of action.giveHand) {
        if (taken.includes(g)) return 'Não pode devolver o mesmo tipo que acabou de pegar.';
      }
      if (pool.length + taken.length > HAND_LIMIT) return `Sua mão não pode passar de ${HAND_LIMIT} cartas.`;
      return null;
    }
    case 'sell': {
      const info = goodInfo(action.good);
      const have = handCount(me, action.good);
      if (action.count < 1) return 'Selecione cartas para vender.';
      if (action.count > have) return 'Você não tem tantas cartas desse tipo.';
      if (action.count < info.minSell) {
        return `${info.name} só pode ser vendido a partir de ${info.minSell} cartas.`;
      }
      return null;
    }
  }
}

function refillMarket(r: Round, slots: (Card | null)[]): void {
  const out: Card[] = [];
  for (const s of slots) {
    if (s !== null) { out.push(s); continue; }
    const c = r.deck.pop();
    if (c !== undefined) out.push(c);
  }
  r.market = out;
}

export function scorePlayer(p: Player, camelToken: boolean): number {
  const sum = (a: number[]) => a.reduce((x, y) => x + y, 0);
  return sum(p.goods) + sum(p.bonus) + (camelToken ? CAMELS.tokenValue : 0);
}

export function computeResult(r: Round, reason: 'piles' | 'deck'): RoundResult {
  const [a, b] = r.players;
  let camelToken: PlayerIdx | null = null;
  if (a.herd > b.herd) camelToken = 0;
  else if (b.herd > a.herd) camelToken = 1;
  const sum = (x: number[]) => x.reduce((s, v) => s + v, 0);
  const scores: [number, number] = [
    scorePlayer(a, camelToken === 0),
    scorePlayer(b, camelToken === 1),
  ];
  let winner: PlayerIdx | null = null;
  let decidedBy: RoundResult['decidedBy'] = 'empate';
  if (scores[0] !== scores[1]) {
    winner = scores[0] > scores[1] ? 0 : 1;
    decidedBy = 'rupias';
  } else if (a.bonus.length !== b.bonus.length) {
    winner = a.bonus.length > b.bonus.length ? 0 : 1;
    decidedBy = 'bonus';
  } else if (a.goods.length !== b.goods.length) {
    winner = a.goods.length > b.goods.length ? 0 : 1;
    decidedBy = 'fichas';
  }
  return {
    scores,
    goodsTotals: [sum(a.goods), sum(b.goods)],
    bonusTotals: [sum(a.bonus), sum(b.bonus)],
    bonusCounts: [a.bonus.length, b.bonus.length],
    goodsCounts: [a.goods.length, b.goods.length],
    camels: [a.herd, b.herd],
    camelToken, winner, decidedBy, reason,
  };
}

/** Aplica uma ação. Nunca muta o jogo recebido. */
export function applyAction(game: Game, action: Action): ApplyResult {
  const err = validate(game, action);
  if (err) return { ok: false, error: err };

  const g = structuredClone(game);
  const r = g.round;
  const who = r.turn;
  const me = r.players[who];
  let event: TurnEvent;

  switch (action.type) {
    case 'take': {
      const slots: (Card | null)[] = r.market.slice();
      const c = slots[action.index] as GoodId;
      slots[action.index] = null;
      me.hand.push(c);
      me.hand = sortHand(me.hand);
      refillMarket(r, slots);
      event = { player: who, kind: 'take', taken: [c], count: 1 };
      break;
    }
    case 'camels': {
      const slots: (Card | null)[] = r.market.map((c) => (c === 'camel' ? null : c));
      const n = r.market.filter((c) => c === 'camel').length;
      me.herd += n;
      refillMarket(r, slots);
      event = { player: who, kind: 'camels', count: n };
      break;
    }
    case 'exchange': {
      const idx = action.take.slice().sort((x, y) => x - y);
      const taken = idx.map((i) => r.market[i] as GoodId);
      const given: Card[] = [...action.giveHand, ...Array<Card>(action.giveCamels).fill('camel')];
      const slots: (Card | null)[] = r.market.slice();
      idx.forEach((marketIdx, k) => { slots[marketIdx] = given[k] as Card; });
      for (const gv of action.giveHand) me.hand.splice(me.hand.indexOf(gv), 1);
      me.herd -= action.giveCamels;
      me.hand.push(...taken);
      me.hand = sortHand(me.hand);
      r.market = slots as Card[];
      event = { player: who, kind: 'exchange', taken, given, count: taken.length };
      break;
    }
    case 'sell': {
      for (let i = 0; i < action.count; i++) {
        me.hand.splice(me.hand.indexOf(action.good), 1);
        r.discard.push(action.good);
      }
      const pile = r.piles[action.good];
      let tokens = 0;
      for (let i = 0; i < action.count; i++) {
        const v = pile.shift();
        if (v === undefined) break;
        me.goods.push(v);
        tokens++;
      }
      const kind = bonusKindFor(action.count);
      let got: BonusKind | null = null;
      if (kind !== null) {
        const v = r.bonus[kind].shift();
        if (v !== undefined) { me.bonus.push(v); got = kind; }
      }
      event = { player: who, kind: 'sell', good: action.good, count: action.count, tokens, gotBonus: got };
      break;
    }
  }

  r.turnNo++;

  // fim de rodada
  if (emptyPileCount(r) >= 3) r.endReason = 'piles';
  else if (r.market.length < MARKET_SIZE) r.endReason = 'deck';

  if (r.endReason) {
    r.over = true;
    r.result = computeResult(r, r.endReason);
    g.history.push(r.result);
    if (r.result.winner !== null) {
      g.seals[r.result.winner]++;
      if (g.seals[r.result.winner] >= SEALS_TO_WIN) g.winner = r.result.winner;
    }
  } else {
    r.turn = other(who);
  }
  return { ok: true, game: g, event };
}

/** Total de rúpias que o próprio jogador já tem (sem ficha de camelo). */
export function currentRupees(p: Player): number {
  return scorePlayer(p, false);
}
