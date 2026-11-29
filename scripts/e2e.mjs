// Teste ponta a ponta (Chrome headless): fluxo de jogo, persistência, offline e PWA.
import http from 'node:http';
import { readFileSync, existsSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';
import puppeteer from 'puppeteer-core';

const root = new URL('../dist/', import.meta.url).pathname;
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  let p = join(root, decodeURIComponent(new URL(req.url, 'http://x').pathname));
  if (existsSync(p) && statSync(p).isDirectory()) p = join(p, 'index.html');
  if (!existsSync(p)) { res.writeHead(404); return res.end('nf'); }
  res.writeHead(200, { 'content-type': types[extname(p)] ?? 'application/octet-stream' });
  res.end(readFileSync(p));
});
await new Promise((r) => server.listen(4173, r));
const URL_ = 'http://localhost:4173/';

const out = '/tmp/shots/';
import { mkdirSync } from 'node:fs';
mkdirSync(out, { recursive: true });
const ok = (c, m) => { if (!c) throw new Error('FALHOU: ' + m); console.log('ok  ', m); };

const browser = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: 'new', args: ['--no-sandbox', '--disable-gpu'] });
const page = await browser.newPage();
await page.setViewport({ width: 390, height: 844, deviceScaleFactor: 2, isMobile: true, hasTouch: true });
const errors = [];
page.on('pageerror', (e) => errors.push(String(e)));
page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });

const text = () => page.evaluate(() => document.getElementById('app').innerText);
const click = (sel) => page.click(sel);
const exists = (sel) => page.$(sel).then(Boolean);
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

await page.goto(URL_, { waitUntil: 'networkidle0' });
await wait(300);
ok((await text()).includes('Instalar') && (await text()).includes('sem internet'), 'tela de instalação própria aparece (botão Instalar)');
await page.screenshot({ path: out + '1-install.png' });
await click('[data-act=skip-install]');
ok((await text()).includes('Nova partida'), 'menu');
await page.screenshot({ path: out + '2-menu.png' });

// service worker ativo?
const swReady = await page.evaluate(async () => { const r = await navigator.serviceWorker.ready; await new Promise((res) => { if (r.active?.state === 'activated') res(); else r.active?.addEventListener('statechange', () => r.active.state === 'activated' && res()); setTimeout(res, 3000); }); return !!r.active; });
ok(swReady, 'service worker registrado e ativo');
const cached = await page.evaluate(async () => { const ks = await caches.keys(); const c = await caches.open(ks[0]); return (await c.keys()).map((r) => new URL(r.url).pathname); });
ok(cached.includes('/index.html') && cached.some((u) => u.endsWith('.js')) && cached.some((u) => u.endsWith('.css')) && cached.includes('/manifest.webmanifest'), 'precache do app shell: ' + cached.length + ' arquivos');
const manifest = await page.evaluate(() => fetch('manifest.webmanifest').then((r) => r.json()));
ok(manifest.display === 'standalone' && manifest.icons.length >= 3, 'manifest standalone com ícones');

// nova partida
await click('[data-act=newgame]');
await page.screenshot({ path: out + '3-newgame.png' });
await page.$eval('#n0', (e) => { e.value = ''; });
await page.type('#n0', 'Ana');
await page.$eval('#n1', (e) => { e.value = ''; });
await page.type('#n1', 'Bruno');
await click('[data-act=start]');
ok((await text()).includes('Passe o aparelho'), 'tela de passagem de aparelho');
await page.screenshot({ path: out + '4-handoff.png' });
ok(!(await exists('.hand')), 'mão não está no DOM durante a passagem');
await click('[data-act=reveal]');
ok(await exists('.hand .card'), 'mão aparece após revelar');
await page.screenshot({ path: out + '5-play.png' });

// helper: jogada simples via UI (pega 1 mercadoria) ou camelos
async function takeSomething() {
  const idx = await page.evaluate(() => {
    const m = [...document.querySelectorAll('.market .card')];
    const i = m.findIndex((b) => !b.getAttribute('aria-label').includes('Camelo'));
    return i;
  });
  await page.click(`.market .card[data-i="${idx}"]`);
  const label = await page.$eval('[data-act=confirm]', (b) => b.textContent);
  ok(label.startsWith('Pegar'), 'botão de ação: ' + label);
  await page.screenshot({ path: out + '6-selected.png' });
  await click('[data-act=confirm]');
}
const handBefore = await page.$$eval('.hand .card', (c) => c.length);
await takeSomething();
ok((await text()).includes('Passe o aparelho para'), 'após jogar, cobre a mesa');
ok((await text()).includes('pegou'), 'log público da jogada');

// recarrega no meio da partida: persistência em IndexedDB e privacidade
await page.reload({ waitUntil: 'networkidle0' });
await wait(300);
ok((await text()).includes('Passe o aparelho para'), 'recarregar retoma a partida na tela de passagem (mão oculta)');
await click('[data-act=reveal]');
const p2hand = await page.$$eval('.hand .card', (c) => c.length);
ok(p2hand >= 1, 'jogador 2 vê a própria mão (' + p2hand + ' cartas)');

// venda inválida (luxo com 1 carta) e válida
const info = await page.evaluate(() => [...document.querySelectorAll('.hand .card')].map((b) => b.getAttribute('aria-label').replace('Mão: ', '')));
console.log('mão J2:', info.join(', '));
await page.click('.hand .card[data-i="0"]');
await wait(50);
const lbl = await page.$eval('[data-act=confirm]', (b) => ({ t: b.textContent, d: b.disabled }));
console.log('vender 1:', JSON.stringify(lbl));
await click('[data-act=clear]');

// jogo simulado até o fim via UI: bot que sempre vende o que puder, senão pega
async function botTurn() {
  return page.evaluate(() => {
    const q = (s) => [...document.querySelectorAll(s)];
    const click = (el) => el.click();
    const H = (i) => document.querySelector(`.hand .card[data-i="${i}"]`);
    const M = (i) => document.querySelector(`.market .card[data-i="${i}"]`);
    const hand = q('.hand .card');
    const labels = hand.map((b) => b.getAttribute('aria-label').replace('Mão: ', ''));
    const groups = {};
    labels.forEach((l, i) => (groups[l] ??= []).push(i));
    const luxo = ['Diamante', 'Ouro', 'Prata'];
    // vende o maior grupo válido
    let best = null;
    for (const [l, idx] of Object.entries(groups)) {
      const min = luxo.includes(l) ? 2 : 1;
      if (idx.length >= min && (!best || idx.length > best[1].length)) best = [l, idx];
    }
    const confirm = () => document.querySelector('[data-act=confirm]');
    if (best && (best[1].length >= 3 || labels.length >= 6)) {
      best[1].forEach((i) => click(H(i)));
      if (!confirm().disabled) { click(confirm()); return 'sell'; }
      document.querySelector('[data-act=clear]').click();
    }
    const mk = q('.market .card');
    const camels = mk.filter((b) => b.getAttribute('aria-label').includes('Camelo'));
    if (labels.length < 7) {
      const g = mk.find((b) => !b.getAttribute('aria-label').includes('Camelo'));
      if (g) { click(M(mk.indexOf(g))); if (!confirm().disabled) { click(confirm()); return 'take'; } document.querySelector('[data-act=clear]').click(); }
    }
    if (camels.length) { click(M(mk.indexOf(camels[0]))); if (!confirm().disabled) { click(confirm()); return 'camels'; } document.querySelector('[data-act=clear]').click(); }
    if (best) { best[1].forEach((i) => click(H(i))); if (!confirm().disabled) { click(confirm()); return 'sell2'; } }
    return 'stuck';
  });
}
let turns = 0;
let end = false;
while (turns < 900 && !end) {
  const t = await text();
  if (t.includes('Fim de jogo')) { end = true; break; }
  if (t.includes('Fim da rodada')) { if (turns % 5 === 0) await page.screenshot({ path: out + `7-roundend-${turns}.png` }); await click('[data-act=next-round]'); continue; }
  if (t.includes('Passe o aparelho')) { await click('[data-act=reveal]'); continue; }
  const r = await botTurn();
  if (r === 'stuck') throw new Error('bot travou');
  turns++;
}
ok(end, `partida completa jogada pela UI em ${turns} turnos`);
await page.screenshot({ path: out + '8-gameend.png' });
const st = await text();
ok(/Selo de Excelência/.test(st) || /supremo/.test(st), 'tela final com vencedor');
await click('[data-act=finish]');
await click('[data-act=stats]');
ok((await text()).includes('Vitórias'), 'histórico registrou a partida');
await page.screenshot({ path: out + '9-stats.png' });
await click('[data-act=menu]');
await click('[data-act=rules]');
await page.screenshot({ path: out + '10-rules.png' });

// OFFLINE: recarrega sem rede
await page.setOfflineMode(true);
await page.goto(URL_, { waitUntil: 'networkidle0' });
await wait(300);
ok((await text()).includes('Nova partida') || (await text()).includes('Continuar'), 'carrega 100% offline a partir do cache');
await page.setOfflineMode(false);

ok(errors.length === 0, 'sem erros de console/página' + (errors.length ? ': ' + errors.join(' | ') : ''));
await browser.close();
server.close();
console.log('E2E OK');
