import { describe, expect, it } from 'vitest';
import { GOODS, GOOD_IDS, HAND_LIMIT, type Card, type GoodId } from '../src/data';
import {
  applyAction, computeResult, newGame, nextRound, validate,
  type Action, type Game, type Player,
} from '../src/engine';
import { mulberry32 } from '../src/rng';

const mk = (seed = 1): Game => newGame(['A', 'B'], seed, 0);

function countAll(g: Game): Record<string, number> {
  const r = g.round;
  const acc: Record<string, number> = {};
  const add = (c: Card, n = 1) => { acc[c] = (acc[c] ?? 0) + n; };
  r.deck.forEach((c) => add(c));
  r.discard.forEach((c) => add(c));
  r.market.forEach((c) => add(c));
  r.players.forEach((p) => { p.hand.forEach((c) => add(c)); add('camel', p.herd); });
  return acc;
}

describe('montagem da rodada', () => {
  it('segue a seção 6.1', () => {
    const g = mk(42);
    const r = g.round;
    expect(r.market).toHaveLength(5);
    expect(r.players[0].hand.length + r.players[0].herd).toBe(5);
    expect(r.players[1].hand.length + r.players[1].herd).toBe(5);
    expect(r.deck.length).toBe(52 - 10 - 2);
    const total = countAll(g);
    for (const x of GOODS) expect(total[x.id]).toBe(x.cards);
    expect(total.camel).toBe(11);
    expect(r.piles.diamond).toEqual([7, 7, 5, 5, 5]);
    expect(r.bonus[3].slice().sort()).toEqual([1, 1, 2, 2, 2, 3, 3].sort());
    expect(r.bonus[4]).toHaveLength(6);
    expect(r.bonus[5]).toHaveLength(5);
    expect(r.market.slice(0, 3)).toEqual(['camel', 'camel', 'camel']);
  });
  it('é determinística por semente', () => {
    expect(mk(7).round.deck).toEqual(mk(7).round.deck);
    expect(mk(7).round.deck).not.toEqual(mk(8).round.deck);
  });
});

function withHand(g: Game, hand: GoodId[], herd = 0): Game {
  const c = structuredClone(g);
  c.round.players[c.round.turn].hand = hand;
  c.round.players[c.round.turn].herd = herd;
  return c;
}

describe('vender', () => {
  it('luxo exige 2 cartas', () => {
    const g = withHand(mk(), ['gold', 'cloth']);
    expect(validate(g, { type: 'sell', good: 'gold', count: 1 })).toMatch(/a partir de 2/);
    expect(validate(g, { type: 'sell', good: 'cloth', count: 1 })).toBeNull();
  });
  it('recebe fichas do topo e bônus de 3/4/5+', () => {
    let g = withHand(mk(), ['leather', 'leather', 'leather', 'leather', 'leather', 'leather']);
    const res = applyAction(g, { type: 'sell', good: 'leather', count: 3 });
    expect(res.ok).toBe(true);
    if (!res.ok) return;
    g = res.game;
    expect(g.round.players[0].goods).toEqual([4, 3, 2]);
    expect(g.round.players[0].bonus).toHaveLength(1);
    expect(res.event.gotBonus).toBe(3);
    expect(g.round.turn).toBe(1);
  });
  it('vender 5+ dá bônus de 5 e vender 2 não dá bônus', () => {
    const g = withHand(mk(), ['silver', 'silver', 'silver', 'silver', 'silver', 'silver']);
    const a = applyAction(g, { type: 'sell', good: 'silver', count: 5 });
    if (!a.ok) throw new Error(a.error);
    expect(a.event.gotBonus).toBe(5);
    expect(a.game.round.players[0].goods).toEqual([5, 5, 5, 5, 5]);
    const b = applyAction(g, { type: 'sell', good: 'silver', count: 2 });
    if (!b.ok) throw new Error(b.error);
    expect(b.event.gotBonus).toBeNull();
  });
  it('vender mais do que há de fichas dá as restantes e ainda o bônus', () => {
    let g = withHand(mk(), ['diamond', 'diamond', 'diamond', 'diamond', 'diamond', 'diamond']);
    g.round.piles.diamond = [5];
    const res = applyAction(g, { type: 'sell', good: 'diamond', count: 4 });
    if (!res.ok) throw new Error(res.error);
    expect(res.game.round.players[0].goods).toEqual([5]);
    expect(res.event.gotBonus).toBe(4);
    g = res.game;
  });
});

describe('pegar / camelos / trocar', () => {
  const setMarket = (g: Game, m: Card[]) => { const c = structuredClone(g); c.round.market = m; return c; };

  it('pegar 1 repõe o mercado e respeita limite de mão', () => {
    const g = setMarket(mk(), ['gold', 'camel', 'camel', 'camel', 'leather']);
    const deckBefore = g.round.deck.length;
    const res = applyAction(withHand(g, ['cloth', 'cloth']), { type: 'take', index: 0 });
    if (!res.ok) throw new Error(res.error);
    expect(res.game.round.market).toHaveLength(5);
    expect(res.game.round.deck.length).toBe(deckBefore - 1);
    expect(res.game.round.players[0].hand).toContain('gold');
    const full = withHand(g, Array<GoodId>(HAND_LIMIT).fill('cloth'));
    expect(validate(full, { type: 'take', index: 0 })).toMatch(/7/);
    expect(validate(g, { type: 'take', index: 1 })).toMatch(/Camelos/);
  });

  it('pegar camelos leva todos e repõe', () => {
    const g = setMarket(mk(), ['gold', 'camel', 'camel', 'camel', 'leather']);
    const res = applyAction(withHand(g, ['cloth'], 2), { type: 'camels' });
    if (!res.ok) throw new Error(res.error);
    expect(res.game.round.players[0].herd).toBe(5);
    expect(res.game.round.market).toHaveLength(5);
    expect(validate(setMarket(mk(), ['gold', 'gold', 'cloth', 'cloth', 'leather']), { type: 'camels' })).not.toBeNull();
  });

  it('camelos não contam para o limite de mão', () => {
    const g = setMarket(mk(), ['camel', 'camel', 'camel', 'gold', 'gold']);
    const full = withHand(g, Array<GoodId>(HAND_LIMIT).fill('cloth'), 3);
    expect(validate(full, { type: 'camels' })).toBeNull();
  });

  it('troca: regras de quantidade, tipo repetido e limite', () => {
    const g = withHand(setMarket(mk(), ['gold', 'diamond', 'camel', 'camel', 'leather']), ['cloth', 'spice', 'gold'], 2);
    const ex = (a: Partial<Extract<Action, { type: 'exchange' }>>): Action => ({
      type: 'exchange', take: [0, 1], giveHand: [], giveCamels: 0, ...a,
    });
    expect(validate(g, ex({ take: [0], giveHand: ['cloth'] }))).toMatch(/pelo menos 2/);
    expect(validate(g, ex({ giveHand: ['cloth'] }))).toMatch(/exatamente 2/);
    expect(validate(g, ex({ giveHand: ['gold', 'cloth'] }))).toMatch(/mesmo tipo/);
    expect(validate(g, ex({ giveHand: ['cloth'], giveCamels: 1 }))).toBeNull();
    expect(validate(g, ex({ giveCamels: 3 }))).toMatch(/exatamente|camelos/);
    expect(validate(g, ex({ take: [0, 2], giveCamels: 2 }))).toMatch(/Camelos/);
    const res = applyAction(g, ex({ giveHand: ['cloth', 'spice'] }));
    if (!res.ok) throw new Error(res.error);
    expect(res.game.round.market.slice().sort()).toEqual(['camel', 'camel', 'cloth', 'leather', 'spice'].sort());
    expect(res.game.round.players[0].hand.slice().sort()).toEqual(['diamond', 'gold', 'gold']);
    // limite de mão: 7 na mão, troca 2 por 2 camelos => 9
    const crowded = withHand(g, Array<GoodId>(7).fill('cloth'), 2);
    expect(validate(crowded, ex({ giveCamels: 2 }))).toMatch(/7/);
    expect(validate(crowded, ex({ giveHand: ['cloth', 'cloth'] }))).toBeNull();
  });

  it('troca devolve camelos do rebanho ao mercado', () => {
    const g = withHand(setMarket(mk(), ['gold', 'diamond', 'cloth', 'cloth', 'leather']), ['spice'], 3);
    const res = applyAction(g, { type: 'exchange', take: [0, 1], giveHand: [], giveCamels: 2 });
    if (!res.ok) throw new Error(res.error);
    expect(res.game.round.players[0].herd).toBe(1);
    expect(res.game.round.market.filter((c) => c === 'camel')).toHaveLength(2);
  });
});

describe('fim de rodada e pontuação', () => {
  it('termina quando 3 pilhas esgotam', () => {
    let g = withHand(mk(), ['cloth', 'cloth', 'cloth']);
    g.round.piles.diamond = []; g.round.piles.gold = []; g.round.piles.silver = [1];
    g.round.piles.cloth = [3, 3];
    const res = applyAction(g, { type: 'sell', good: 'cloth', count: 1 });
    if (!res.ok) throw new Error(res.error);
    g = res.game;
    expect(g.round.over).toBe(false);
    g.round.piles.silver = [];
    g.round.piles.cloth = [3, 2];
    const res2 = applyAction(withHand({ ...g, round: { ...g.round, turn: 0 } }, ['cloth']), { type: 'sell', good: 'cloth', count: 1 });
    if (!res2.ok) throw new Error(res2.error);
    expect(res2.game.round.over).toBe(true);
    expect(res2.game.round.endReason).toBe('piles');
    expect(res2.game.seals[0] + res2.game.seals[1]).toBe(1);
  });

  it('termina quando o baralho não repõe o mercado', () => {
    const g = withHand(mk(), ['cloth']);
    g.round.deck = [];
    g.round.market = ['gold', 'gold', 'silver', 'silver', 'spice'];
    const res = applyAction(g, { type: 'take', index: 0 });
    if (!res.ok) throw new Error(res.error);
    expect(res.game.round.over).toBe(true);
    expect(res.game.round.endReason).toBe('deck');
  });

  it('baralho esgotado com mercado cheio ainda não encerra', () => {
    const g = withHand(mk(), ['cloth']);
    g.round.deck = ['leather'];
    g.round.market = ['gold', 'gold', 'silver', 'silver', 'spice'];
    const res = applyAction(g, { type: 'take', index: 0 });
    if (!res.ok) throw new Error(res.error);
    expect(res.game.round.over).toBe(false);
  });

  const base = (a: Partial<Player>, b: Partial<Player>) => {
    const g = mk();
    const r = g.round;
    r.players[0] = { hand: [], herd: 0, goods: [], bonus: [], ...a };
    r.players[1] = { hand: [], herd: 0, goods: [], bonus: [], ...b };
    return r;
  };

  it('ficha de camelo: estritamente mais camelos; empate ninguém', () => {
    expect(computeResult(base({ herd: 3 }, { herd: 2 }), 'piles').camelToken).toBe(0);
    expect(computeResult(base({ herd: 2 }, { herd: 3 }), 'piles').camelToken).toBe(1);
    const t = computeResult(base({ herd: 2 }, { herd: 2 }), 'piles');
    expect(t.camelToken).toBeNull();
    expect(t.scores).toEqual([0, 0]);
  });

  it('pontuação soma mercadorias, bônus e camelo', () => {
    const res = computeResult(base({ goods: [7, 5], bonus: [3], herd: 4 }, { goods: [6, 6, 6], herd: 1 }), 'piles');
    expect(res.scores).toEqual([20, 18]);
    expect(res.winner).toBe(0);
    expect(res.decidedBy).toBe('rupias');
  });

  it('desempate: bônus, depois fichas de mercadoria', () => {
    const a = computeResult(base({ goods: [5, 5], bonus: [2] }, { goods: [5, 4, 3] }), 'piles');
    expect(a.scores[0]).toBe(a.scores[1]);
    expect(a.winner).toBe(0);
    expect(a.decidedBy).toBe('bonus');
    const b = computeResult(base({ goods: [3, 3, 2] }, { goods: [4, 4] }), 'piles');
    expect(b.scores[0]).toBe(b.scores[1]);
    expect(b.winner).toBe(0);
    expect(b.decidedBy).toBe('fichas');
    const c = computeResult(base({ goods: [4] }, { goods: [4] }), 'piles');
    expect(c.winner).toBeNull();
    expect(c.decidedBy).toBe('empate');
  });

  it('selos: 2 selos vencem; quem perdeu começa a próxima rodada', () => {
    let g = mk(5);
    const finish = (winner: 0 | 1) => {
      const c = structuredClone(g);
      const r = c.round;
      r.players[winner].goods = [5];
      r.players[winner === 0 ? 1 : 0].goods = [];
      r.players[0].herd = 0; r.players[1].herd = 0;
      r.piles.diamond = []; r.piles.gold = []; r.piles.silver = [];
      r.turn = winner as 0 | 1;
      r.players[winner].hand = ['cloth'];
      r.piles.cloth = [1];
      return applyAction(c, { type: 'sell', good: 'cloth', count: 1 });
    };
    const r1 = finish(0);
    if (!r1.ok) throw new Error(r1.error);
    g = r1.game;
    expect(g.seals).toEqual([1, 0]);
    expect(g.winner).toBeNull();
    g = nextRound(g);
    expect(g.roundNo).toBe(2);
    expect(g.round.starter).toBe(1);
    expect(g.round.turn).toBe(1);
    const r2 = finish(0);
    if (!r2.ok) throw new Error(r2.error);
    expect(r2.game.seals).toEqual([2, 0]);
    expect(r2.game.winner).toBe(0);
  });
});

describe('simulação aleatória (invariantes)', () => {
  function legalActions(g: Game): Action[] {
    const r = g.round;
    const me = r.players[r.turn];
    const out: Action[] = [];
    r.market.forEach((_, i) => out.push({ type: 'take', index: i }));
    out.push({ type: 'camels' });
    for (const id of GOOD_IDS) for (let n = 1; n <= 7; n++) out.push({ type: 'sell', good: id, count: n });
    const rnd = mulberry32(g.round.turnNo + 17);
    for (let k = 0; k < 10; k++) {
      const n = 2 + Math.floor(rnd() * 3);
      const take = [0, 1, 2, 3, 4].sort(() => rnd() - 0.5).slice(0, n);
      const giveCamels = Math.min(me.herd, Math.floor(rnd() * (n + 1)));
      const giveHand = me.hand.slice().sort(() => rnd() - 0.5).slice(0, n - giveCamels);
      out.push({ type: 'exchange', take, giveHand, giveCamels });
    }
    return out.filter((a) => validate(g, a) === null);
  }

  it('conserva as 55 cartas, nunca passa de 7 e sempre termina', () => {
    for (let seed = 1; seed <= 150; seed++) {
      let g = newGame(['A', 'B'], seed, (seed % 2) as 0 | 1);
      const rnd = mulberry32(seed * 31);
      let guard = 0;
      while (g.winner === null && guard++ < 3000) {
        if (g.round.over) { g = nextRound(g); continue; }
        const acts = legalActions(g);
        if (acts.length === 0) break;
        const act = acts[Math.floor(rnd() * acts.length)] as Action;
        const res = applyAction(g, act);
        expect(res.ok).toBe(true);
        if (!res.ok) return;
        g = res.game;
        const tot = countAll(g);
        for (const x of GOODS) expect(tot[x.id]).toBe(x.cards);
        expect(tot.camel).toBe(11);
        for (const p of g.round.players) expect(p.hand.length).toBeLessThanOrEqual(HAND_LIMIT);
        expect(g.round.market.length).toBeLessThanOrEqual(5);
      }
      expect(guard).toBeLessThan(3000);
    }
  });
});
