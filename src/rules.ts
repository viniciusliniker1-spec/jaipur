import { BONUS, CAMELS, GOODS, HAND_LIMIT, MARKET_SIZE, SEALS_TO_WIN } from './data';
import { goodsToken } from './art';

const sum = (a: readonly number[]) => a.reduce((x, y) => x + y, 0);

export function rulesHtml(): string {
  const rows = GOODS.map((g) => `<tr>
    <td><span class="tk-sm">${goodsToken(g.id, g.tokens[0] ?? 0)}</span> ${g.name}</td>
    <td>${g.cards}</td><td>${g.minSell}</td><td class="vals">${g.tokens.join(' · ')}</td><td>${sum(g.tokens)}</td></tr>`).join('');
  return `
<h2>Como jogar</h2>
<p class="lead">Dois mercadores, uma praça. Vença a rodada acumulando mais rúpias e conquiste <b>${SEALS_TO_WIN} Selos de Excelência</b> para vencer a partida.</p>

<h3>Preparação (automática)</h3>
<ul>
  <li>3 camelos abrem o <b>Mercado</b>; cada jogador recebe 5 cartas; o mercado completa ${MARKET_SIZE} cartas.</li>
  <li>Os camelos que você receber vão direto para o seu <b>Rebanho</b> (não contam no limite de mão).</li>
  <li>Fichas de mercadoria ficam em pilhas, do maior valor para o menor. Fichas de bônus têm valor secreto.</li>
</ul>

<h3>No seu turno: escolha UMA ação</h3>
<div class="rule"><b>1. Pegar cartas do mercado</b>
  <ul>
    <li><b>Pegar 1 mercadoria:</b> a carta vai para a mão e o mercado é reposto.</li>
    <li><b>Trocar 2 ou mais:</b> pegue 2+ mercadorias e devolva a mesma quantidade (da mão e/ou do rebanho de camelos). Nunca devolva um tipo que acabou de pegar.</li>
    <li><b>Pegar todos os camelos:</b> todos os camelos do mercado vão para o seu rebanho.</li>
  </ul>
  Limite de mão: no máximo <b>${HAND_LIMIT} cartas</b>.
</div>
<div class="rule"><b>2. Vender cartas</b> de um único tipo. Cada carta vendida rende 1 ficha do topo da pilha. Diamante, Ouro e Prata exigem vender ao menos <b>2 cartas</b>.
  <ul><li>Vender <b>3</b>, <b>4</b> ou <b>5+</b> cartas dá também 1 ficha de bônus correspondente.</li></ul>
</div>

<h3>Fim da rodada</h3>
<ul>
  <li>Quando <b>3 pilhas</b> de fichas de mercadoria se esgotam, ou o baralho não consegue repor o mercado.</li>
  <li>Quem tem <b>estritamente mais camelos</b> ganha a ficha de camelo (+${CAMELS.tokenValue}). Empate: ninguém.</li>
  <li>Mais rúpias vence a rodada e ganha 1 Selo. Empate: mais fichas de bônus; depois, mais fichas de mercadoria.</li>
  <li>Quem perdeu a rodada começa a próxima.</li>
</ul>

<h3>Mercadorias e fichas</h3>
<div class="tbl-wrap"><table class="tbl">
  <thead><tr><th>Mercadoria</th><th>Cartas</th><th>Venda mín.</th><th>Fichas</th><th>Soma</th></tr></thead>
  <tbody>${rows}</tbody>
</table></div>
<p class="muted">Camelos: ${CAMELS.cards} cartas · Bônus de 3 cartas: ${BONUS[3].length} fichas (1 a 3) · de 4: ${BONUS[4].length} (4 a 6) · de 5+: ${BONUS[5].length} (8 a 10).</p>

<h3>Passando o aparelho</h3>
<p>Depois de cada jogada, a mesa fica coberta. Entregue o aparelho ao outro jogador, que toca em <b>“Ver minha mão”</b>. Sua mão, seus camelos e o valor dos seus bônus ficam escondidos do adversário.</p>`;
}
