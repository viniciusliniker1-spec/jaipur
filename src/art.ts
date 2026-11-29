/**
 * Toda a arte do jogo é SVG inline gerado aqui (nenhum arquivo de imagem).
 * Um único "sprite" com <symbol>s é injetado no DOM e as cartas só o referenciam via <use>.
 */
import type { GoodId } from './data';

const n = (v: number) => Math.round(v * 100) / 100;
const SERIF = `Georgia, 'Times New Roman', 'Noto Serif', serif`;

/* ---------- gradientes e padrões ---------- */
const defs = `
<defs>
  <radialGradient id="g-parch" cx="50%" cy="45%" r="75%">
    <stop offset="0" stop-color="#F7E9C6"/><stop offset=".65" stop-color="#E8CE98"/><stop offset="1" stop-color="#CDA566"/>
  </radialGradient>
  <linearGradient id="g-frame" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#B97A3C"/><stop offset=".5" stop-color="#7B431D"/><stop offset="1" stop-color="#A5642F"/>
  </linearGradient>
  <linearGradient id="g-gold" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#FFE98F"/><stop offset=".45" stop-color="#E2B33A"/><stop offset="1" stop-color="#A77512"/>
  </linearGradient>
  <linearGradient id="g-gold-d" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#C79A2B"/><stop offset="1" stop-color="#7C560C"/>
  </linearGradient>
  <linearGradient id="g-silver" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#F4F6F8"/><stop offset=".5" stop-color="#B3BCC6"/><stop offset="1" stop-color="#6D7783"/>
  </linearGradient>
  <linearGradient id="g-silver-d" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#8F99A5"/><stop offset="1" stop-color="#4F5863"/>
  </linearGradient>
  <linearGradient id="g-brass" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#F2CF6B"/><stop offset=".5" stop-color="#B98822"/><stop offset="1" stop-color="#7A540F"/>
  </linearGradient>
  <radialGradient id="g-velvet" cx="45%" cy="30%" r="80%">
    <stop offset="0" stop-color="#C02A44"/><stop offset=".6" stop-color="#8D1230"/><stop offset="1" stop-color="#4E0618"/>
  </radialGradient>
  <linearGradient id="g-leather" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#5C3519"/><stop offset=".35" stop-color="#A66B3A"/><stop offset=".7" stop-color="#8A5428"/><stop offset="1" stop-color="#4E2D14"/>
  </linearGradient>
  <linearGradient id="g-leather-v" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#B27442"/><stop offset="1" stop-color="#6B4020"/>
  </linearGradient>
  <linearGradient id="g-purple" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#9A62B8"/><stop offset=".5" stop-color="#6A3A8C"/><stop offset="1" stop-color="#3F1D5E"/>
  </linearGradient>
  <linearGradient id="g-crimson-cloth" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#C23A5A"/><stop offset="1" stop-color="#6B1030"/>
  </linearGradient>
  <linearGradient id="g-camel" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#E6C48B"/><stop offset=".7" stop-color="#C9A06A"/><stop offset="1" stop-color="#A67C48"/>
  </linearGradient>
  <linearGradient id="g-peacock" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#2AA6C9"/><stop offset=".5" stop-color="#14589E"/><stop offset="1" stop-color="#0B2F6B"/>
  </linearGradient>
  <linearGradient id="g-stone" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#9A9A94"/><stop offset=".5" stop-color="#C9C8C0"/><stop offset="1" stop-color="#6F6F6A"/>
  </linearGradient>
  <linearGradient id="g-navy" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#1B2C5E"/><stop offset="1" stop-color="#0C1533"/>
  </linearGradient>
  <radialGradient id="g-wax" cx="40%" cy="35%" r="75%">
    <stop offset="0" stop-color="#D94560"/><stop offset=".6" stop-color="#9C1432"/><stop offset="1" stop-color="#5B0A1E"/>
  </radialGradient>
  <radialGradient id="g-shadow" cx="50%" cy="50%" r="50%">
    <stop offset="0" stop-color="#3A2410" stop-opacity=".55"/><stop offset="1" stop-color="#3A2410" stop-opacity="0"/>
  </radialGradient>
<clipPath id="clip-tok"><circle cx="50" cy="46" r="27"/></clipPath>
</defs>`;

/* ---------- helpers de desenho ---------- */
function gem(x: number, y: number, s: number, c: [string, string, string, string], rot = 0): string {
  const P = (px: number, py: number) => `${n(px * s)},${n(py * s)}`;
  const poly = (pts: string, fill: string) =>
    `<polygon points="${pts}" fill="${fill}" stroke="rgba(40,10,20,.55)" stroke-width="${n(s * 0.04)}" stroke-linejoin="round"/>`;
  return `<g transform="translate(${n(x)} ${n(y)}) rotate(${rot})">
    ${poly([P(-0.5, -0.6), P(0.5, -0.6), P(1, -0.1), P(-1, -0.1)].join(' '), c[0])}
    ${poly([P(-0.5, -0.6), P(-1, -0.1), P(-0.3, -0.1)].join(' '), c[1])}
    ${poly([P(0.5, -0.6), P(1, -0.1), P(0.3, -0.1)].join(' '), c[1])}
    ${poly([P(-1, -0.1), P(0, 1), P(-0.3, -0.1)].join(' '), c[2])}
    ${poly([P(1, -0.1), P(0, 1), P(0.3, -0.1)].join(' '), c[3])}
    ${poly([P(-0.3, -0.1), P(0.3, -0.1), P(0, 1)].join(' '), c[0])}
    <polygon points="${P(-0.3, -0.5)} ${P(0.05, -0.5)} ${P(-0.1, -0.3)}" fill="rgba(255,255,255,.7)"/>
  </g>`;
}
const RUBY: [string, string, string, string] = ['#F0506E', '#C21F45', '#8E0F2C', '#B3183A'];

function ingot(x: number, y: number, w: number, h: number): string {
  const d = 9;
  return `<g>
    <polygon points="${x + 4},${y} ${x + w - 4},${y} ${x + w - 4 + d},${y - d * 0.6} ${x + 4 + d},${y - d * 0.6}" fill="#FFF0A8" stroke="#8A6210" stroke-width=".8"/>
    <polygon points="${x + w - 4},${y} ${x + w - 4 + d},${y - d * 0.6} ${x + w + d},${y + h - d * 0.6} ${x + w},${y + h}" fill="url(#g-gold-d)" stroke="#8A6210" stroke-width=".8"/>
    <polygon points="${x + 4},${y} ${x + w - 4},${y} ${x + w},${y + h} ${x},${y + h}" fill="url(#g-gold)" stroke="#8A6210" stroke-width=".8"/>
    <rect x="${x + 10}" y="${y + 4}" width="${w - 20}" height="${n(h * 0.28)}" rx="2" fill="rgba(255,255,255,.28)"/>
  </g>`;
}

/* ---------- moldura barroca ---------- */





/* ---------- ilustrações das 7 frentes ---------- */







/* ---------- pavão (verso) ---------- */
function peacockFan(cx: number, cy: number, len: number, count: number, spread: number, rotate: number): string {
  let o = '';
  for (let i = 0; i < count; i++) {
    const t = count === 1 ? 0.5 : i / (count - 1);
    const a = ((rotate - spread / 2 + t * spread) * Math.PI) / 180;
    const x2 = cx + Math.cos(a) * len;
    const y2 = cy + Math.sin(a) * len;
    const mx = cx + Math.cos(a) * len * 0.5 + Math.sin(a) * 8;
    const my = cy + Math.sin(a) * len * 0.5 - Math.cos(a) * 8;
    const deg = (a * 180) / Math.PI;
    o += `<path d="M${n(cx)} ${n(cy)} Q${n(mx)} ${n(my)} ${n(x2)} ${n(y2)}" fill="none" stroke="#1B6B44" stroke-width="2.6" stroke-linecap="round"/>`;
    o += `<path d="M${n(cx)} ${n(cy)} Q${n(mx)} ${n(my)} ${n(x2)} ${n(y2)}" fill="none" stroke="#4FB27A" stroke-width=".8" stroke-linecap="round" opacity=".8"/>`;
    o += `<g transform="translate(${n(x2)} ${n(y2)}) rotate(${n(deg)})"><ellipse rx="8.5" ry="5.6" fill="#1E8A5A" stroke="#0E4A30" stroke-width=".8"/><ellipse rx="6" ry="4" fill="#E2B33A"/><ellipse rx="4" ry="2.8" fill="#1E6FB8"/><ellipse cx=".5" rx="1.8" ry="1.4" fill="#0A1A3A"/></g>`;
  }
  return o;
}


/* ---------- sprite ---------- */
function symbol(id: string, body: string, vb = '0 0 200 300'): string {
  return `<symbol id="${id}" viewBox="${vb}">${body}</symbol>`;
}

const NAMES: Record<GoodId, string> = {
  diamond: 'Diamante', gold: 'Ouro', silver: 'Prata', cloth: 'Tecido', spice: 'Especiaria', leather: 'Couro',
};
const COLORS: Record<GoodId, string> = {
  diamond: '#96192A', gold: '#BC8A26', silver: '#808A96', cloth: '#6C428A', spice: '#3A7644', leather: '#7A5436',
};


/* ---------- fichas ---------- */
const ICON = (): Record<GoodId | 'camel' | 'bag', string> => ({
  diamond: gem(50, 50, 20, RUBY),
  gold: `<g transform="translate(-4 -2)">${ingot(30, 44, 36, 14)}${ingot(40, 30, 30, 14)}</g>`,
  silver: `<ellipse cx="50" cy="56" rx="22" ry="9" fill="url(#g-silver)" stroke="#4F5863" stroke-width="1.2"/><path d="M38 28 C37 44 42 52 50 54 C58 52 63 44 62 28 Z" fill="url(#g-silver)" stroke="#4F5863" stroke-width="1.4"/><ellipse cx="50" cy="28" rx="12" ry="3.4" fill="url(#g-silver-d)"/>`,
  cloth: `<path d="M24 62 Q38 50 50 58 Q64 66 76 54 L76 70 Q64 80 50 72 Q38 64 24 76 Z" fill="url(#g-crimson-cloth)" stroke="#2A0F3A" stroke-width="1.2"/><path d="M28 44 Q40 34 52 42 Q64 50 74 40 L74 56 Q64 66 52 58 Q40 50 28 60 Z" fill="url(#g-purple)" stroke="#2A0F3A" stroke-width="1.2"/>`,
  spice: `<path d="M26 46 Q28 70 50 70 Q72 70 74 46 Z" fill="url(#g-brass)" stroke="#5A3A08" stroke-width="1.2"/><ellipse cx="50" cy="46" rx="24" ry="7" fill="#7A540F" stroke="#5A3A08" stroke-width="1"/><ellipse cx="50" cy="42" rx="18" ry="9" fill="#F0A81C"/><circle cx="44" cy="40" r="2" fill="#FFC93A"/><circle cx="54" cy="43" r="2" fill="#D88A0E"/>`,
  leather: `<rect x="26" y="36" width="42" height="26" fill="url(#g-leather)" stroke="#3C2008" stroke-width="1.2"/><ellipse cx="26" cy="49" rx="5" ry="13" fill="#6B3E1C" stroke="#3C2008" stroke-width="1.2"/><ellipse cx="68" cy="49" rx="5" ry="13" fill="#C28A56" stroke="#3C2008" stroke-width="1.2"/>`,
  camel: `<g clip-path="url(#clip-tok)"><svg x="21" y="17" width="58" height="58" viewBox="30 170 330 330"><image href="${cardUrl('camel')}" width="420" height="630"/></svg></g>`,
  bag: `<path d="M38 36 C42 28 58 28 62 36 L70 66 Q50 76 30 66 Z" fill="url(#g-leather-v)" stroke="#3C2008" stroke-width="1.4"/><path d="M40 36 H60" stroke="#E2B33A" stroke-width="3" stroke-linecap="round"/><circle cx="50" cy="54" r="8" fill="url(#g-gold)" stroke="#7C560C" stroke-width="1"/><text x="50" y="58" text-anchor="middle" font-family="${SERIF}" font-weight="700" font-size="11" fill="#7C560C">₹</text>`,
});

function ring(color: string, id: string): string {
  return symbol(id, `
    <circle cx="50" cy="50" r="48" fill="#4A2610"/>
    <circle cx="50" cy="50" r="46" fill="${color}" stroke="#F2CF6B" stroke-width="1.6"/>
    <circle cx="50" cy="50" r="38" fill="url(#g-parch)" stroke="#3C1D0A" stroke-width="1.4"/>
    <circle cx="50" cy="50" r="34" fill="none" stroke="${color}" stroke-width="1" stroke-dasharray="2.4 2.4" opacity=".8"/>`, '0 0 100 100');
}

function wax(): string {
  let p = '';
  const N = 14;
  for (let i = 0; i < N * 2; i++) {
    const a = (i * Math.PI) / N;
    const r = i % 2 === 0 ? 46 : 41;
    p += `${n(50 + Math.cos(a) * r)},${n(50 + Math.sin(a) * r)} `;
  }
  let petals = '';
  for (let i = 0; i < 8; i++) {
    petals += `<path d="M50 50 C40 38 42 24 50 18 C58 24 60 38 50 50 Z" fill="url(#g-gold)" stroke="#7C560C" stroke-width=".8" transform="rotate(${i * 45} 50 50)"/>`;
  }
  return `<polygon points="${p}" fill="url(#g-wax)" stroke="#3E0614" stroke-width="1.6" stroke-linejoin="round"/>
    <circle cx="50" cy="50" r="34" fill="none" stroke="#E7A9B4" stroke-width="1.2" opacity=".6"/>
    ${petals}<circle cx="50" cy="50" r="6" fill="#9C1432" stroke="#F2CF6B" stroke-width="1.4"/>`;
}

export function sprite(): string {
  const ids = Object.keys(NAMES) as GoodId[];
  let s = defs;
  for (const id of ids) {
    s += ring(COLORS[id], `tk-${id}`);
    s += symbol(`ic-${id}`, ICON()[id], '0 0 100 100');
  }
  s += ring('#B58A4A', 'tk-camel') + symbol('ic-camel', ICON().camel, '0 0 100 100');
  s += ring('#7B431D', 'tk-bonus') + symbol('ic-bag', ICON().bag, '0 0 100 100');
  s += symbol('seal', wax(), '0 0 100 100');
  s += symbol('seal-empty', `<circle cx="50" cy="50" r="44" fill="rgba(60,30,10,.25)" stroke="#E2B33A" stroke-width="3" stroke-dasharray="5 4" opacity=".95"/>`, '0 0 100 100');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">${s}</svg>`;
}

/* ---------- peças prontas para o DOM ---------- */
const CARD_URLS = import.meta.glob('./assets/cards/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const cardUrl = (k: string): string => CARD_URLS[`./assets/cards/${k}.webp`] ?? '';
const BADGE: Record<string, string> = { diamond: 'D', gold: 'O', silver: 'P', cloth: 'T', spice: 'E', leather: 'C', camel: '' };

/** Carta com a arte final oficial (WebP gerado das artes do dossiê) + selo de identificação discreto. */
export function cardSvg(kind: GoodId | 'camel' | 'back'): string {
  const color = kind === 'back' ? '' : kind === 'camel' ? '#B58A4A' : COLORS[kind];
  const badge = kind === 'back' ? '' : `<i class="bdg" style="--c:${color}">${BADGE[kind] || '<svg viewBox="0 0 24 24"><path d="M3 17c0-4 2-8 5-5 1-4 5-4 6 0 3-1 5 2 5 5z" fill="#FFF3D1"/></svg>'}</i>`;
  return `<span class="cardimg"><img src="${cardUrl(kind)}" alt="" draggable="false" decoding="async">${badge}</span>`;
}

/** Ficha de mercadoria: frente (valor pequeno) ou verso (valor grande). */
export function goodsToken(good: GoodId, value: number, big = false): string {
  const fs = big ? 38 : 22;
  return `<svg class="tok" viewBox="0 0 100 100" aria-hidden="true"><use href="#tk-${good}"/>
    ${big ? '' : `<g transform="translate(0 -3)"><use href="#ic-${good}"/></g>`}
    <text x="50" y="${big ? 61 : 82}" text-anchor="middle" font-family="${SERIF}" font-weight="800" font-size="${fs}" fill="#3C1D0A">${value}</text></svg>`;
}

export function bonusToken(kind: 3 | 4 | 5, value?: number): string {
  const label = kind === 5 ? '5+' : String(kind);
  if (value !== undefined) {
    return `<svg class="tok" viewBox="0 0 100 100" aria-hidden="true"><use href="#tk-bonus"/><text x="50" y="62" text-anchor="middle" font-family="${SERIF}" font-weight="800" font-size="38" fill="#3C1D0A">${value}</text></svg>`;
  }
  return `<svg class="tok" viewBox="0 0 100 100" aria-hidden="true"><use href="#tk-bonus"/><use href="#ic-bag"/>
    <text x="50" y="84" text-anchor="middle" font-family="${SERIF}" font-weight="800" font-size="19" fill="#3C1D0A">${label}</text></svg>`;
}

export function camelToken(): string {
  return `<svg class="tok" viewBox="0 0 100 100" aria-hidden="true"><use href="#tk-camel"/><use href="#ic-camel"/>
    <text x="50" y="82" text-anchor="middle" font-family="${SERIF}" font-weight="800" font-size="22" fill="#3C1D0A">5</text></svg>`;
}

export function sealSvg(filled: boolean): string {
  return `<svg class="seal" viewBox="0 0 100 100" aria-hidden="true"><use href="#${filled ? 'seal' : 'seal-empty'}"/></svg>`;
}

export const GOOD_NAMES = NAMES;
export const GOOD_COLORS = COLORS;

/** Pavão dourado simplificado — usado no ícone do app e na tela inicial. */
export function iconSvg(maskable: boolean): string {
  const pad = maskable ? 0 : 0;
  const body = `<defs>${defs.replace('<defs>', '').replace('</defs>', '')}
    <radialGradient id="ibg" cx="50%" cy="40%" r="75%"><stop offset="0" stop-color="#7A1230"/><stop offset=".7" stop-color="#3E0A1E"/><stop offset="1" stop-color="#1A0510"/></radialGradient></defs>`;
  const k = maskable ? 0.74 : 0.9;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">${body}
  <rect x="${pad}" y="${pad}" width="512" height="512" ${maskable ? '' : 'rx="112"'} fill="url(#ibg)"/>
  <g transform="translate(256 262) scale(${k}) translate(-256 -262)">
    <circle cx="256" cy="256" r="214" fill="none" stroke="#E2B33A" stroke-width="6"/>
    <circle cx="256" cy="256" r="200" fill="none" stroke="#B98822" stroke-width="2" stroke-dasharray="3 9" stroke-linecap="round"/>
    <g transform="translate(256 330) scale(2.4) translate(-100 -176)">${peacockFan(100, 176, 80, 13, 150, -90)}</g>
    <ellipse cx="256" cy="344" rx="42" ry="30" fill="url(#g-peacock)" stroke="#07204A" stroke-width="4"/>
    <path d="M256 330 C256 300 266 280 262 262" fill="none" stroke="#07204A" stroke-width="30" stroke-linecap="round"/>
    <path d="M256 330 C256 300 266 280 262 262" fill="none" stroke="url(#g-peacock)" stroke-width="24" stroke-linecap="round"/>
    <circle cx="262" cy="254" r="17" fill="#1E6FB8" stroke="#07204A" stroke-width="4"/>
    <circle cx="268" cy="250" r="4" fill="#0A1A3A"/>
    <path d="M279 256 l22 6 l-22 6 z" fill="#E2B33A"/>
    <circle cx="256" cy="226" r="6" fill="#2AA6C9"/><circle cx="244" cy="230" r="5" fill="#2AA6C9"/><circle cx="268" cy="228" r="5" fill="#2AA6C9"/>
    <text x="256" y="452" text-anchor="middle" font-family="${SERIF}" font-weight="800" font-size="70" letter-spacing="8" fill="#F2CF6B" stroke="#7C560C" stroke-width="1.4">JAIPUR</text>
  </g></svg>`;
}
