// QA visual: cria um estado com mão cheia e tira screenshots (usa Chrome headless).
import http from 'node:http';
import { existsSync, readFileSync, statSync } from 'node:fs';
import { extname, join } from 'node:path';
import puppeteer from 'puppeteer-core';
import { newGame } from '../src/engine';

const g = newGame(['Ana', 'Bruno'], 1234, 0);
const me = g.round.players[0];
me.hand = ['diamond', 'diamond', 'gold', 'silver', 'cloth', 'cloth', 'leather'];
me.herd = 3;
g.round.market = ['camel', 'spice', 'leather', 'camel', 'gold'];
g.round.piles.leather = [];
g.round.players[1].goods = [5, 3];
g.round.players[1].bonus = [3];
const session = { game: g, phase: 'handoff', lastLog: 'Bruno vendeu 3× Couro e ganhou 3 fichas e uma ficha de bônus (3).', fresh: [1, 4] };

const root = new URL('../dist/', import.meta.url).pathname;
const types: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml' };
const server = http.createServer((req, res) => {
  let p = join(root, new URL(req.url ?? '/', 'http://x').pathname);
  if (existsSync(p) && statSync(p).isDirectory()) p = join(p, 'index.html');
  if (!existsSync(p)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, { 'content-type': types[extname(p)] ?? 'application/octet-stream' });
  res.end(readFileSync(p));
});
await new Promise<void>((r) => server.listen(4175, r));
const b = await puppeteer.launch({ executablePath: '/usr/bin/google-chrome', headless: true, args: ['--no-sandbox'] });
const sizes: Array<[number, number, string]> = [[390, 844, 'a'], [375, 667, 'b'], [1280, 800, 'c']];
for (const [w, h, tag] of sizes) {
  const page = await b.newPage();
  await page.setViewport({ width: w, height: h, deviceScaleFactor: 2, isMobile: w < 600, hasTouch: w < 600 });
  await page.goto('http://localhost:4175/', { waitUntil: 'networkidle0' });
  await page.evaluate((s) => new Promise<void>((res) => {
    const rq = indexedDB.open('jaipur', 1);
    rq.onupgradeneeded = () => rq.result.createObjectStore('kv');
    rq.onsuccess = () => {
      const tx = rq.result.transaction('kv', 'readwrite');
      tx.objectStore('kv').put(s, 'session');
      tx.objectStore('kv').put({ names: ['Ana', 'Bruno'], installDismissed: true }, 'settings');
      tx.oncomplete = () => res();
    };
  }), session as never);
  await page.reload({ waitUntil: 'networkidle0' });
  await page.click('[data-act=reveal]');
  await page.click('.market .card[data-i="1"]');
  await page.click('.market .card[data-i="2"]');
  await page.click('.hand .card[data-i="4"]');
  await page.click('[data-act="herd+"]');
  await new Promise((r) => setTimeout(r, 700));
  await page.screenshot({ path: `/tmp/shots/qa-${tag}-exchange.png` });
  await page.click('[data-act=clear]');
  await page.click('.hand .card[data-i="0"]');
  await page.click('.hand .card[data-i="1"]');
  await new Promise((r) => setTimeout(r, 300));
  await page.screenshot({ path: `/tmp/shots/qa-${tag}-sell.png` });
  await page.close();
}
await b.close();
server.close();
