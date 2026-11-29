import {
  bonusToken, camelToken, cardSvg, goodsToken, iconSvg, sealSvg,
} from './art';
import { derive, type App } from './app';
import {
  BONUS, GOODS, HAND_LIMIT, SEALS_TO_WIN, goodInfo, type BonusKind, type GoodId,
} from './data';
import { currentRupees, emptyPileCount, type Game, type PlayerIdx } from './engine';
import { rulesHtml } from './rules';

export const esc = (s: string): string =>
  s.replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c] as string));

const pl = (n: number, a: string, b: string) => `${n} ${n === 1 ? a : b}`;

const ICONS = {
  menu: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M4 7h16M4 12h16M4 17h16" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" fill="none"/></svg>',
  help: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><circle cx="12" cy="12" r="9.5" stroke="currentColor" stroke-width="2" fill="none"/><path d="M9.2 9.4a2.8 2.8 0 1 1 4.2 2.4c-.9.6-1.4 1.1-1.4 2.1" stroke="currentColor" stroke-width="2" stroke-linecap="round" fill="none"/><circle cx="12" cy="17.2" r="1.2" fill="currentColor"/></svg>',
  back: '<svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true"><path d="M15 5l-7 7 7 7" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>',
  share: '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M12 15V4m0 0L8 8m4-4l4 4M6 11v8h12v-8" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" fill="none"/></svg>',
};

const camelIcon = '<svg class="ico" viewBox="0 0 100 100" aria-hidden="true"><use href="#ic-camel"/></svg>';

/* ---------- telas ---------- */
function install(a: App): string {
  const steps = a.iosHint
    ? `<ol class="steps"><li>Toque em <b>Compartilhar</b> ${ICONS.share} na barra do Safari.</li><li>Escolha <b>“Adicionar à Tela de Início”</b>.</li><li>Abra o Jaipur pelo ícone — funciona sem internet.</li></ol>`
    : a.canInstall
      ? '<p class="muted">Instale para jogar em tela cheia e sem internet.</p>'
      : '<p class="muted">No menu do navegador, escolha <b>“Instalar app”</b> ou <b>“Adicionar à tela inicial”</b>. Depois disso, o jogo funciona sem internet.</p>';
  return `<main class="screen center install">
    <div class="logo" aria-hidden="true">${iconSvg(false).replace('<svg ', '<svg class="logo-svg" ')}</div>
    <h1>Jaipur</h1>
    <p class="lead">O jogo de cartas dos mercadores, para dois jogadores no mesmo aparelho.</p>
    ${steps}
    <div class="stack">
      ${a.canInstall ? '<button class="btn primary" data-act="install">Instalar</button>' : ''}
      <button class="btn ${a.canInstall ? 'ghost' : 'primary'}" data-act="skip-install">${a.canInstall ? 'Agora não' : 'Continuar no navegador'}</button>
    </div>
    <p class="tiny">Sem contas, sem anúncios, sem rede. Nada sai do seu aparelho.</p>
  </main>`;
}

function menu(a: App): string {
  const s = a.session;
  const resumeTxt = s
    ? `Rodada ${s.game.roundNo} · ${esc(s.game.names[0])} ${s.game.seals[0]} × ${s.game.seals[1]} ${esc(s.game.names[1])}`
    : '';
  return `<main class="screen center menu">
    <div class="hero" aria-hidden="true"><div class="hero-card back">${cardSvg('back')}</div><div class="hero-card camel">${cardSvg('camel')}</div><div class="hero-card gold">${cardSvg('gold')}</div></div>
    <h1>Jaipur</h1>
    <p class="lead">Mercadores de Rajastão — 2 jogadores, 1 aparelho</p>
    <div class="stack">
      ${s ? `<button class="btn primary" data-act="resume">Continuar partida<small>${resumeTxt}</small></button>` : ''}
      <button class="btn ${s ? '' : 'primary'}" data-act="newgame">Nova partida</button>
      <button class="btn" data-act="rules">Regras</button>
      <button class="btn" data-act="stats">Histórico</button>
      ${!a.installed ? '<button class="btn ghost" data-act="install-screen">Instalar app</button>' : ''}
    </div>
    <p class="tiny">Funciona offline · progresso salvo neste aparelho</p>
  </main>`;
}

function newgame(a: App): string {
  const [n0, n1] = a.settings.names;
  return `<main class="screen">
    <header class="bar"><button class="icon-btn" data-act="menu" aria-label="Voltar">${ICONS.back}</button><h2>Nova partida</h2><span class="sp"></span></header>
    <div class="panel">
      <p class="muted">Vence quem conquistar ${SEALS_TO_WIN} Selos de Excelência. Quem começa é sorteado.</p>
      <label class="field"><span>Jogador 1</span><input id="n0" data-name="0" maxlength="16" autocomplete="off" autocapitalize="words" value="${esc(n0)}"></label>
      <label class="field"><span>Jogador 2</span><input id="n1" data-name="1" maxlength="16" autocomplete="off" autocapitalize="words" value="${esc(n1)}"></label>
      <button class="btn primary" data-act="start">Começar</button>
      ${a.session ? '<p class="tiny warn">Isto substitui a partida em andamento.</p>' : ''}
    </div>
  </main>`;
}

function rules(): string {
  return `<main class="screen">
    <header class="bar"><button class="icon-btn" data-act="back" aria-label="Voltar">${ICONS.back}</button><h2>Regras</h2><span class="sp"></span></header>
    <div class="panel scroll prose">${rulesHtml()}</div>
  </main>`;
}

function stats(a: App): string {
  const m = a.matches;
  const wins = new Map<string, number>();
  const played = new Map<string, number>();
  m.forEach((r) => {
    r.names.forEach((nm) => played.set(nm, (played.get(nm) ?? 0) + 1));
    const w = r.names[r.winner];
    wins.set(w, (wins.get(w) ?? 0) + 1);
  });
  const table = [...played.keys()].sort((x, y) => (wins.get(y) ?? 0) - (wins.get(x) ?? 0))
    .map((nm) => `<tr><td>${esc(nm)}</td><td>${played.get(nm)}</td><td>${wins.get(nm) ?? 0}</td></tr>`).join('');
  const hist = m.slice(0, 12).map((r) => {
    const d = new Date(r.t).toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit' });
    return `<li><span>${d}</span> <b>${esc(r.names[r.winner])}</b> venceu ${r.seals[r.winner]}×${r.seals[r.winner === 0 ? 1 : 0]} contra ${esc(r.names[r.winner === 0 ? 1 : 0])}</li>`;
  }).join('');
  return `<main class="screen">
    <header class="bar"><button class="icon-btn" data-act="menu" aria-label="Voltar">${ICONS.back}</button><h2>Histórico</h2><span class="sp"></span></header>
    <div class="panel scroll">
      ${m.length === 0 ? '<p class="muted">Nenhuma partida concluída ainda.</p>' : `
      <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Mercador</th><th>Partidas</th><th>Vitórias</th></tr></thead><tbody>${table}</tbody></table></div>
      <h3>Últimas partidas</h3><ul class="hist">${hist}</ul>
      <button class="btn ghost" data-act="reset-stats">${a.confirmReset ? 'Toque de novo para apagar' : 'Apagar histórico'}</button>`}
    </div>
  </main>`;
}

function pause(a: App): string {
  return `<main class="screen center">
    <h2>Pausa</h2>
    <div class="stack">
      <button class="btn primary" data-act="resume">Voltar ao jogo</button>
      <button class="btn" data-act="rules-from-game">Regras</button>
      <button class="btn" data-act="menu">Menu (partida salva)</button>
      <button class="btn ghost danger" data-act="abandon">${a.confirmReset ? 'Toque de novo para abandonar' : 'Abandonar partida'}</button>
    </div>
  </main>`;
}

/* ---------- jogo ---------- */
function seals(g: Game, p: PlayerIdx): string {
  let s = '';
  for (let i = 0; i < SEALS_TO_WIN; i++) s += sealSvg(i < g.seals[p]);
  return `<span class="seals" aria-label="${pl(g.seals[p], 'selo', 'selos')}">${s}</span>`;
}

function handoff(a: App): string {
  const s = a.session;
  if (!s) return '';
  const g = s.game;
  const who = g.round.turn;
  return `<main class="screen center handoff">
    <div class="curtain-card" aria-hidden="true">${cardSvg('back')}</div>
    <p class="muted">${esc(s.lastLog ?? '')}</p>
    <h2>Passe o aparelho para<br><span class="who">${esc(g.names[who])}</span></h2>
    <p class="tiny">Rodada ${g.roundNo} · placar ${esc(g.names[0])} ${g.seals[0]} × ${g.seals[1]} ${esc(g.names[1])}</p>
    <button class="btn primary big" data-act="reveal">Sou ${esc(g.names[who])} — ver minha mão</button>
  </main>`;
}

function pileCell(g: Game, id: GoodId): string {
  const pile = g.round.piles[id];
  const top = pile[0];
  const info = goodInfo(id);
  return `<div class="pile ${top === undefined ? 'empty' : ''}" style="--c:${info.color}">
    <div class="stack-tokens">${top === undefined ? '<span class="ghost-tok"></span>' : `${pile.length > 1 ? '<i class="under u2"></i>' : ''}${pile.length > 2 ? '<i class="under u3"></i>' : ''}${goodsToken(id, top)}`}</div>
    <span class="cnt">${top === undefined ? 'fim' : `×${pile.length}`}</span>
  </div>`;
}

function bonusCell(g: Game, k: BonusKind): string {
  const left = g.round.bonus[k].length;
  const total = BONUS[k].length;
  return `<div class="pile bonus ${left === 0 ? 'empty' : ''}">
    <div class="stack-tokens">${left === 0 ? '<span class="ghost-tok"></span>' : bonusToken(k)}</div>
    <span class="cnt">${left}/${total}</span></div>`;
}

function board(g: Game): string {
  return `<section class="board" aria-label="Fichas">
    <div class="row goods">${GOODS.map((x) => pileCell(g, x.id)).join('')}</div>
    <div class="row bonuses">${([3, 4, 5] as const).map((k) => bonusCell(g, k)).join('')}
      <div class="pile camel"><div class="stack-tokens">${camelToken()}</div><span class="cnt">+5</span></div></div>
  </section>`;
}

function market(g: Game, a: App): string {
  const fresh = a.session?.fresh ?? [];
  const cards = g.round.market.map((c, i) => {
    const sel = a.sel.market.includes(i);
    const label = c === 'camel' ? 'Camelo' : goodInfo(c).name;
    return `<button class="card mk ${sel ? 'sel' : ''} ${fresh.includes(i) ? 'fresh' : ''}" data-act="mkt" data-i="${i}" aria-pressed="${sel}" aria-label="Mercado ${i + 1}: ${label}">${cardSvg(c)}</button>`;
  }).join('');
  return `<section class="market" aria-label="Mercado">${cards}</section>`;
}

function hand(g: Game, a: App): string {
  const me = g.round.players[g.round.turn];
  const n = me.hand.length;
  const cards = me.hand.map((c, i) => {
    const sel = a.sel.hand.includes(i);
    return `<button class="card hd ${sel ? 'sel' : ''}" style="--i:${i};--n:${n};--d:${Math.max(1, n - 1)}" data-act="hand" data-i="${i}" aria-pressed="${sel}" aria-label="Mão: ${goodInfo(c).name}">${cardSvg(c)}</button>`;
  }).join('');
  return `<div class="hand" aria-label="Sua mão">${cards || '<p class="muted">Mão vazia.</p>'}</div>`;
}

function play(a: App): string {
  const s = a.session;
  if (!s) return '';
  const g = s.game;
  const r = g.round;
  const meIdx = r.turn;
  const oppIdx: PlayerIdx = meIdx === 0 ? 1 : 0;
  const me = r.players[meIdx];
  const opp = r.players[oppIdx];
  const d = derive();
  const hasMarketGoods = a.sel.market.some((k) => r.market[k] !== 'camel');
  const stepper = hasMarketGoods && me.herd > 0
    ? `<div class="stepper" role="group" aria-label="Camelos a devolver"><button class="mini" data-act="herd-" ${a.sel.herd <= 0 ? 'disabled' : ''} aria-label="Menos um camelo">−</button><span>${camelIcon}<b>${a.sel.herd}</b></span><button class="mini" data-act="herd+" ${a.sel.herd >= me.herd ? 'disabled' : ''} aria-label="Mais um camelo">+</button></div>`
    : '';
  const hasSel = a.sel.market.length + a.sel.hand.length + a.sel.herd > 0;
  const tone = a.error ? 'bad' : d.tone;
  return `<main class="game">
    <header class="top">
      <button class="icon-btn" data-act="pause" aria-label="Menu">${ICONS.menu}</button>
      <div class="round"><b>Rodada ${g.roundNo}</b><small>Baralho ${r.deck.length} · Pilhas esgotadas ${emptyPileCount(r)}/3</small></div>
      <button class="icon-btn" data-act="rules-from-game" aria-label="Regras">${ICONS.help}</button>
    </header>
    <section class="opp">
      <div class="who"><b>${esc(g.names[oppIdx])}</b>${seals(g, oppIdx)}</div>
      <div class="chips"><span>Mão ${opp.hand.length}</span><span>Fichas ${opp.goods.length}</span><span>Bônus ${opp.bonus.length}</span><span>Camelos ?</span></div>
    </section>
    ${board(g)}
    ${market(g, a)}
    <section class="me">
      <div class="who"><b>${esc(g.names[meIdx])}</b>${seals(g, meIdx)}
        <span class="chips mine"><span title="Rúpias das suas fichas">₹ ${currentRupees(me)}</span><span>${camelIcon} ${me.herd}</span><span>${me.hand.length}/${HAND_LIMIT}</span></span></div>
      ${hand(g, a)}
    </section>
    <footer class="actions">
      <p class="hint ${tone}" role="status" aria-live="polite">${esc(a.error ?? d.hint)}</p>
      <div class="btns">
        ${stepper}
        <button class="btn ghost small" data-act="clear" ${hasSel ? '' : 'disabled'}>Limpar</button>
        <button class="btn primary grow" data-act="confirm" ${d.action ? '' : 'disabled'}>${esc(d.label)}</button>
      </div>
    </footer>
  </main>`;
}

function roundEnd(a: App): string {
  const s = a.session;
  if (!s) return '';
  const g = s.game;
  const res = g.round.result;
  if (!res) return '';
  const final = s.phase === 'gameEnd';
  const col = (p: PlayerIdx) => {
    const win = res.winner === p;
    return `<th class="${win ? 'win' : ''}">${esc(g.names[p])}</th>`;
  };
  const cell = (v: string, p: PlayerIdx) => `<td class="${res.winner === p ? 'win' : ''}">${v}</td>`;
  const both = (f: (p: PlayerIdx) => string) => `${cell(f(0), 0)}${cell(f(1), 1)}`;
  const reason = res.reason === 'piles' ? '3 pilhas de fichas se esgotaram.' : 'O baralho acabou e o mercado não pôde ser reposto.';
  const by = { rupias: '', bonus: ' (desempate: mais fichas de bônus)', fichas: ' (desempate: mais fichas de mercadoria)', empate: '' }[res.decidedBy];
  const verdict = res.winner === null
    ? 'Empate total — ninguém recebe o Selo.'
    : `${esc(g.names[res.winner])} conquista um Selo de Excelência${by}.`;
  const champ = final && g.winner !== null
    ? `<div class="champ"><div class="seal-big">${sealSvg(true)}</div><h2>${esc(g.names[g.winner])} é o mercador supremo!</h2><p class="muted">${g.seals[0]} × ${g.seals[1]} em Selos de Excelência</p></div>`
    : '';
  return `<main class="screen roundend">
    <h2>${final ? 'Fim de jogo' : `Fim da rodada ${g.roundNo}`}</h2>
    <p class="muted">${reason}</p>
    ${champ}
    <div class="tbl-wrap"><table class="tbl score">
      <thead><tr><th></th>${col(0)}${col(1)}</tr></thead>
      <tbody>
        <tr><th>Mercadorias</th>${both((p) => `${res.goodsTotals[p]}<small> (${res.goodsCounts[p]})</small>`)}</tr>
        <tr><th>Bônus</th>${both((p) => `${res.bonusTotals[p]}<small> (${res.bonusCounts[p]})</small>`)}</tr>
        <tr><th>Camelos</th>${both((p) => `${res.camels[p]}${res.camelToken === p ? '<small> +5</small>' : ''}`)}</tr>
        <tr class="total"><th>Total</th>${both((p) => `${res.scores[p]}`)}</tr>
      </tbody></table></div>
    <p class="verdict">${verdict}</p>
    <div class="score-seals"><div>${esc(g.names[0])} ${seals(g, 0)}</div><div>${esc(g.names[1])} ${seals(g, 1)}</div></div>
    <div class="stack">
      ${final
    ? '<button class="btn primary" data-act="newgame">Nova partida</button><button class="btn" data-act="finish">Menu</button>'
    : `<button class="btn primary" data-act="next-round">Próxima rodada</button>`}
    </div>
  </main>`;
}

/* ---------- composição ---------- */
export function view(a: App): string {
  if (!a.ready) return '<main class="screen center"><p class="muted">Carregando…</p></main>';
  switch (a.screen) {
    case 'install': return install(a);
    case 'menu': return menu(a);
    case 'newgame': return newgame(a);
    case 'rules': return rules();
    case 'stats': return stats(a);
    case 'pause': return pause(a);
    case 'game': {
      const s = a.session;
      if (!s) return menu(a);
      if (s.phase === 'handoff') return handoff(a);
      if (s.phase === 'roundEnd' || s.phase === 'gameEnd') return roundEnd(a);
      return play(a);
    }
  }
}
