/**
 * Toda a arte do jogo é SVG inline gerado aqui (nenhum arquivo de imagem).
 * Um único "sprite" com <symbol>s é injetado no DOM e as cartas só o referenciam via <use>.
 */
import type { GoodId } from './data';
import { mulberry32 } from './rng';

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
const DIAM: [string, string, string, string] = ['#FFFFFF', '#CFE6F5', '#9CBFD8', '#B9D7EA'];

function ingot(x: number, y: number, w: number, h: number): string {
  const d = 9;
  return `<g>
    <polygon points="${x + 4},${y} ${x + w - 4},${y} ${x + w - 4 + d},${y - d * 0.6} ${x + 4 + d},${y - d * 0.6}" fill="#FFF0A8" stroke="#8A6210" stroke-width=".8"/>
    <polygon points="${x + w - 4},${y} ${x + w - 4 + d},${y - d * 0.6} ${x + w + d},${y + h - d * 0.6} ${x + w},${y + h}" fill="url(#g-gold-d)" stroke="#8A6210" stroke-width=".8"/>
    <polygon points="${x + 4},${y} ${x + w - 4},${y} ${x + w},${y + h} ${x},${y + h}" fill="url(#g-gold)" stroke="#8A6210" stroke-width=".8"/>
    <rect x="${x + 10}" y="${y + 4}" width="${w - 20}" height="${n(h * 0.28)}" rx="2" fill="rgba(255,255,255,.28)"/>
  </g>`;
}
function silverBar(x: number, y: number, w: number, h: number): string {
  const d = 9;
  return `<g>
    <polygon points="${x + 4},${y} ${x + w - 4},${y} ${x + w - 4 + d},${y - d * 0.6} ${x + 4 + d},${y - d * 0.6}" fill="#FFFFFF" stroke="#4F5863" stroke-width=".8"/>
    <polygon points="${x + w - 4},${y} ${x + w - 4 + d},${y - d * 0.6} ${x + w + d},${y + h - d * 0.6} ${x + w},${y + h}" fill="url(#g-silver-d)" stroke="#4F5863" stroke-width=".8"/>
    <polygon points="${x + 4},${y} ${x + w - 4},${y} ${x + w},${y + h} ${x},${y + h}" fill="url(#g-silver)" stroke="#4F5863" stroke-width=".8"/>
  </g>`;
}
function coin(x: number, y: number, r: number, gold: boolean): string {
  const f = gold ? 'url(#g-gold)' : 'url(#g-silver)';
  const s = gold ? '#7C560C' : '#4F5863';
  return `<g>
    <ellipse cx="${x}" cy="${n(y + r * 0.22)}" rx="${r}" ry="${n(r * 0.5)}" fill="${gold ? '#8A6210' : '#555F6B'}"/>
    <ellipse cx="${x}" cy="${y}" rx="${r}" ry="${n(r * 0.5)}" fill="${f}" stroke="${s}" stroke-width=".8"/>
    <ellipse cx="${x}" cy="${y}" rx="${n(r * 0.66)}" ry="${n(r * 0.32)}" fill="none" stroke="${s}" stroke-width=".6" opacity=".7"/>
  </g>`;
}
function coinStack(x: number, y: number, r: number, count: number, gold: boolean): string {
  let o = '';
  for (let i = 0; i < count; i++) o += coin(x, n(y - i * r * 0.28), r, gold);
  return o;
}
function dots(cx: number, cy: number, rx: number, ry: number, count: number, colors: string[], r: number, seed: number): string {
  const rnd = mulberry32(seed);
  let o = '';
  for (let i = 0; i < count; i++) {
    const a = rnd() * Math.PI * 2;
    const d = Math.sqrt(rnd());
    o += `<circle cx="${n(cx + Math.cos(a) * rx * d)}" cy="${n(cy + Math.sin(a) * ry * d)}" r="${n(r * (0.6 + rnd() * 0.7))}" fill="${colors[Math.floor(rnd() * colors.length)] as string}"/>`;
  }
  return o;
}
function shadow(cx: number, cy: number, rx: number, ry: number): string {
  return `<ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" fill="url(#g-shadow)"/>`;
}

/* ---------- moldura barroca ---------- */
const CORNER = `M0 0 C26 0 38 8 38 24 C38 36 28 40 22 34 C16 28 22 20 29 23
  M0 0 C0 26 8 38 24 38 C36 38 40 28 34 22 C28 16 20 22 23 29
  M10 10 C20 12 24 18 22 28 M10 10 C12 20 18 24 28 22`;

function frame(dark = false): string {
  const stroke = dark ? '#E2B33A' : '#5A2F12';
  const fill = dark ? 'url(#g-navy)' : 'url(#g-frame)';
  const corner = (tr: string) => `<g transform="${tr}">
      <path d="${CORNER}" fill="none" stroke="${dark ? '#F2CF6B' : '#4B240C'}" stroke-width="5" stroke-linecap="round"/>
      <path d="${CORNER}" fill="none" stroke="${dark ? '#B98822' : '#D49A55'}" stroke-width="2.2" stroke-linecap="round"/>
      <circle cx="9" cy="9" r="4" fill="${dark ? '#F2CF6B' : '#E5B26A'}" stroke="${stroke}" stroke-width="1"/>
    </g>`;
  return `
  <rect x="2" y="2" width="196" height="296" rx="12" fill="${dark ? '#0A1230' : '#4A2610'}"/>
  <rect x="5" y="5" width="190" height="290" rx="10" fill="${fill}" stroke="${stroke}" stroke-width="1.5"/>
  <rect x="13" y="13" width="174" height="274" rx="5" fill="url(#g-parch)" stroke="${dark ? '#F2CF6B' : '#3C1D0A'}" stroke-width="2"/>
  <rect x="17" y="17" width="166" height="266" rx="3" fill="none" stroke="${dark ? '#B98822' : '#9C6330'}" stroke-width="1"/>
  ${corner('translate(17 17)')}
  ${corner('translate(183 17) scale(-1 1)')}
  ${corner('translate(17 283) scale(1 -1)')}
  ${corner('translate(183 283) scale(-1 -1)')}
  <ellipse cx="60" cy="90" rx="38" ry="26" fill="#B9893F" opacity=".10"/>
  <ellipse cx="150" cy="215" rx="40" ry="30" fill="#B9893F" opacity=".10"/>`;
}

function ribbon(label: string, color: string): string {
  return `<g>
    <path d="M24 244 H176 L170 258 L176 272 H24 L30 258 Z" fill="${color}" stroke="#3C1D0A" stroke-width="1.6" stroke-linejoin="round"/>
    <path d="M29 247 H171 M29 269 H171" stroke="#F2CF6B" stroke-width="1" opacity=".8"/>
    <text x="100" y="263" text-anchor="middle" font-family="${SERIF}" font-weight="700" font-size="15" letter-spacing="1.2" fill="#FFF3D1" stroke="rgba(0,0,0,.35)" stroke-width=".4">${label.toUpperCase()}</text>
  </g>`;
}

const GLYPH: Record<string, string> = {
  diamond: 'D', gold: 'O', silver: 'P', cloth: 'T', spice: 'E', leather: 'C',
};

function indexBadge(id: string, color: string): string {
  const inner = id === 'camel'
    ? `<path d="M-8 5 C-8 -1 -5 -6 -2 -2 C0 -6 4 -6 5 -1 C7 0 8 2 8 5 Z" fill="#FFF3D1"/>`
    : `<text x="0" y="5.5" text-anchor="middle" font-family="${SERIF}" font-weight="700" font-size="16" fill="#FFF3D1">${GLYPH[id]}</text>`;
  return `<g transform="translate(35 36)"><circle r="14.5" fill="${color}" stroke="#F2CF6B" stroke-width="2.4"/><circle r="11" fill="none" stroke="rgba(255,255,255,.35)" stroke-width=".8"/>${inner}</g>`;
}

/* ---------- ilustrações das 7 frentes ---------- */
function artDiamond(): string {
  let o = shadow(100, 205, 78, 14);
  o += `<ellipse cx="100" cy="186" rx="76" ry="30" fill="#3E0514"/>`;
  o += `<path d="M24 170 C24 200 60 214 100 214 C140 214 176 200 176 170 Z" fill="url(#g-velvet)" stroke="#2E030E" stroke-width="1.5"/>`;
  o += `<ellipse cx="100" cy="170" rx="76" ry="32" fill="url(#g-velvet)" stroke="#2E030E" stroke-width="1.5"/>`;
  o += `<path d="M34 168 Q100 190 166 168" fill="none" stroke="#E2B33A" stroke-width="2" opacity=".9"/>`;
  o += `<ellipse cx="100" cy="164" rx="56" ry="20" fill="rgba(255,255,255,.07)"/>`;
  for (const [x, y] of [[24, 176], [176, 176], [38, 200], [162, 200]] as const) {
    o += `<g><circle cx="${x}" cy="${y}" r="5" fill="url(#g-gold)" stroke="#7C560C" stroke-width="1"/><path d="M${x} ${y + 3} l-4 16 M${x} ${y + 3} l0 18 M${x} ${y + 3} l4 16" stroke="#E2B33A" stroke-width="2" stroke-linecap="round"/></g>`;
  }
  const rubies: Array<[number, number, number, number]> = [
    [74, 150, 17, -8], [118, 146, 19, 6], [96, 128, 18, 0], [140, 160, 14, 14], [56, 166, 13, -16], [96, 168, 15, 4],
  ];
  for (const [x, y, s, r] of rubies) o += gem(x, y, s, RUBY, r);
  o += gem(80, 122, 12, DIAM, -10) + gem(122, 124, 13, DIAM, 8) + gem(150, 142, 11, DIAM, 18) + gem(50, 148, 10, DIAM, -20);
  o += gem(40, 218, 8, RUBY, -20) + gem(158, 220, 9, DIAM, 18) + gem(64, 226, 7, DIAM, 8) + gem(130, 224, 8, RUBY, -8);
  return o;
}

function artGold(): string {
  let o = shadow(100, 206, 80, 14);
  // joias
  o += `<path d="M24 188 C44 236 156 236 176 188" fill="none" stroke="#7C560C" stroke-width="5" stroke-linecap="round"/>`;
  o += `<path d="M24 188 C44 236 156 236 176 188" fill="none" stroke="url(#g-gold)" stroke-width="3.2" stroke-linecap="round" stroke-dasharray="4 2.4"/>`;
  o += `<circle cx="100" cy="222" r="8" fill="url(#g-gold)" stroke="#7C560C" stroke-width="1.4"/>${gem(100, 222, 6, RUBY)}`;
  o += `<path d="M130 176 C150 170 166 178 160 192 C154 204 138 198 142 188" fill="none" stroke="url(#g-gold)" stroke-width="5" stroke-linecap="round"/>`;
  o += ingot(56, 176, 72, 22) + ingot(96, 178, 60, 20);
  o += ingot(64, 152, 62, 22) + ingot(104, 154, 52, 20);
  o += ingot(76, 128, 62, 22);
  o += ingot(88, 106, 50, 20);
  o += coinStack(40, 206, 15, 3, true) + coinStack(164, 206, 14, 4, true);
  o += coin(60, 212, 13, true) + coin(138, 214, 12, true) + coin(110, 206, 12, true);
  o += `<path d="M96 108 l10 -6 M70 130 l12 -5" stroke="#fff" stroke-width="2" opacity=".6" stroke-linecap="round"/>`;
  return o;
}

function artSilver(): string {
  let o = shadow(100, 214, 82, 14);
  o += `<ellipse cx="100" cy="196" rx="80" ry="30" fill="#4F5863"/>`;
  o += `<ellipse cx="100" cy="192" rx="80" ry="30" fill="url(#g-silver)" stroke="#3E4650" stroke-width="1.5"/>`;
  o += `<ellipse cx="100" cy="194" rx="64" ry="22" fill="url(#g-silver-d)" opacity=".55"/>`;
  o += `<ellipse cx="100" cy="192" rx="72" ry="25" fill="none" stroke="#fff" stroke-width="1.2" opacity=".6" stroke-dasharray="3 3"/>`;
  o += silverBar(120, 178, 40, 14) + silverBar(134, 190, 36, 13) + silverBar(30, 192, 34, 12);
  o += coin(140, 206, 10, false) + coin(54, 208, 11, false) + coin(80, 214, 9, false) + coin(120, 214, 10, false) + coin(150, 190, 9, false);
  // taça
  o += `<ellipse cx="100" cy="188" rx="26" ry="7" fill="#4F5863"/>`;
  o += `<path d="M86 188 C90 178 94 172 94 166 L106 166 C106 172 110 178 114 188 Z" fill="url(#g-silver)" stroke="#3E4650" stroke-width="1.2"/>`;
  o += `<ellipse cx="100" cy="166" rx="9" ry="3" fill="url(#g-silver-d)"/><circle cx="100" cy="174" r="5" fill="url(#g-silver)" stroke="#3E4650" stroke-width="1"/>`;
  o += `<path d="M66 70 C62 108 74 132 100 140 C126 132 138 108 134 70 Z" fill="url(#g-silver)" stroke="#3E4650" stroke-width="1.6"/>`;
  o += `<ellipse cx="100" cy="70" rx="34" ry="9" fill="url(#g-silver-d)" stroke="#3E4650" stroke-width="1.6"/>`;
  o += `<ellipse cx="100" cy="70" rx="29" ry="6.5" fill="#39414B"/>`;
  o += `<path d="M76 84 C82 106 88 120 96 130" stroke="#fff" stroke-width="4" opacity=".55" stroke-linecap="round" fill="none"/>`;
  o += `<path d="M70 92 H130 M72 104 H128" stroke="#4F5863" stroke-width="1.4" opacity=".7"/>`;
  for (let i = 0; i < 6; i++) o += `<path d="M${78 + i * 9} 88 q4 8 0 16" stroke="#4F5863" stroke-width="1" fill="none" opacity=".7"/>`;
  o += `<rect x="92" y="138" width="16" height="30" fill="url(#g-silver)" stroke="#3E4650" stroke-width="1.2"/>`;
  o += `<ellipse cx="100" cy="153" rx="12" ry="4" fill="url(#g-silver)" stroke="#3E4650" stroke-width="1.2"/>`;
  return o;
}

function fold(path: string, grad: string, gold = true): string {
  return `<path d="${path}" fill="url(#${grad})" stroke="#2A0F3A" stroke-width="1.4" stroke-linejoin="round"/>${
    gold ? `<path d="${path}" fill="none" stroke="#E2B33A" stroke-width=".8" stroke-dasharray="2 3" opacity=".8" transform="translate(0 3)"/>` : ''}`;
}
function artCloth(): string {
  let o = shadow(100, 208, 82, 14);
  // pilhas de tecidos dobrados
  o += fold('M26 196 Q60 184 100 192 Q140 200 176 188 L176 214 Q140 224 100 218 Q60 212 26 222 Z', 'g-crimson-cloth');
  o += fold('M30 170 Q64 158 104 166 Q142 174 172 162 L172 190 Q140 198 104 192 Q64 186 30 196 Z', 'g-purple');
  o += fold('M36 146 Q68 134 106 142 Q140 150 166 138 L166 164 Q140 172 106 166 Q68 160 36 170 Z', 'g-crimson-cloth');
  o += fold('M42 122 Q72 112 106 118 Q138 126 160 114 L160 140 Q138 148 106 142 Q72 136 42 146 Z', 'g-purple');
  // tecido solto caindo
  o += fold('M60 100 Q84 82 112 96 Q136 108 150 94 Q150 120 138 128 Q112 134 90 126 Q66 122 60 100 Z', 'g-crimson-cloth');
  o += `<path d="M70 104 Q92 92 112 102 M84 118 Q104 112 128 118" fill="none" stroke="#E2B33A" stroke-width="1.6" stroke-linecap="round" opacity=".9"/>`;
  for (let i = 0; i < 9; i++) {
    const y = 124 + (i % 3) * 26;
    o += `<path d="M${48 + i * 12} ${y} q6 -3 12 0" stroke="#F2CF6B" stroke-width="1.4" fill="none" opacity=".75"/>`;
  }
  // brilho de seda
  o += `<path d="M44 150 Q70 140 100 146" stroke="#fff" stroke-width="2" opacity=".25" fill="none" stroke-linecap="round"/>`;
  o += `<path d="M48 200 Q80 190 104 196" stroke="#fff" stroke-width="2" opacity=".25" fill="none" stroke-linecap="round"/>`;
  // faixa de ouro com bordados
  o += `<path d="M26 206 Q60 196 100 204 Q140 212 176 200" fill="none" stroke="#E2B33A" stroke-width="2"/>`;
  return o;
}

function bowl(cx: number, cy: number, w: number, spice: string[], base: string, seed: number): string {
  return `<g>
    ${shadow(cx, cy + w * 0.9, w * 1.1, w * 0.18)}
    <path d="M${cx - w} ${cy} Q${cx - w * 0.9} ${cy + w * 0.95} ${cx} ${cy + w * 0.95} Q${cx + w * 0.9} ${cy + w * 0.95} ${cx + w} ${cy} Z" fill="url(#g-brass)" stroke="#5A3A08" stroke-width="1.2"/>
    <ellipse cx="${cx}" cy="${cy}" rx="${w}" ry="${n(w * 0.3)}" fill="#7A540F" stroke="#5A3A08" stroke-width="1.2"/>
    <ellipse cx="${cx}" cy="${n(cy - w * 0.04)}" rx="${n(w * 0.86)}" ry="${n(w * 0.22)}" fill="${base}"/>
    <ellipse cx="${cx}" cy="${n(cy - w * 0.14)}" rx="${n(w * 0.74)}" ry="${n(w * 0.3)}" fill="${spice[0] as string}"/>
    ${dots(cx, n(cy - w * 0.16), w * 0.68, w * 0.24, 26, spice, n(w * 0.07), seed)}
    <path d="M${cx - w * 0.7} ${cy + w * 0.2} Q${cx - w * 0.5} ${cy + w * 0.7} ${cx - w * 0.1} ${cy + w * 0.8}" stroke="#fff" stroke-width="1.6" opacity=".35" fill="none" stroke-linecap="round"/>
  </g>`;
}
function star(cx: number, cy: number, r: number): string {
  let p = '';
  for (let i = 0; i < 8; i++) {
    const a1 = (i * Math.PI) / 4;
    const a2 = a1 + Math.PI / 8;
    p += `${n(cx + Math.cos(a1) * r)},${n(cy + Math.sin(a1) * r)} ${n(cx + Math.cos(a2) * r * 0.45)},${n(cy + Math.sin(a2) * r * 0.45)} `;
  }
  return `<polygon points="${p}" fill="#6B3418" stroke="#3E1C0A" stroke-width=".8"/><circle cx="${cx}" cy="${cy}" r="${n(r * 0.18)}" fill="#C89258"/>`;
}
function artSpice(): string {
  let o = '';
  // canelas
  o += `<g transform="rotate(-24 150 100)"><rect x="140" y="62" width="12" height="76" rx="6" fill="#9A5A2A" stroke="#4E2A10" stroke-width="1"/><path d="M146 66 v68" stroke="#5E3216" stroke-width="1"/></g>`;
  o += `<g transform="rotate(-8 162 104)"><rect x="156" y="66" width="11" height="70" rx="5.5" fill="#B06E38" stroke="#4E2A10" stroke-width="1"/><path d="M161 70 v62" stroke="#6E3C1A" stroke-width="1"/></g>`;
  o += `<g transform="rotate(14 172 108)"><rect x="168" y="74" width="10" height="62" rx="5" fill="#9A5A2A" stroke="#4E2A10" stroke-width="1"/></g>`;
  // fundo
  o += bowl(54, 118, 25, ['#5C9A3E', '#7DB84F', '#3D7A2A'], '#2D5A1E', 3);
  o += bowl(100, 104, 28, ['#F0A81C', '#FFC93A', '#D88A0E'], '#B8700A', 5);
  o += bowl(144, 140, 24, ['#6E3A1E', '#8A4A24', '#4A2410'], '#3A1C0C', 7);
  o += bowl(52, 176, 28, ['#6FAF42', '#8DC85C', '#4A8A2C'], '#2F6A20', 11);
  o += bowl(102, 168, 30, ['#C8302A', '#E24A3A', '#9A1E1E'], '#7A1414', 13);
  o += bowl(150, 196, 22, ['#E6862A', '#F6A23C', '#C46A18'], '#A05010', 17);
  o += star(30, 220, 11) + star(92, 224, 10) + star(168, 224, 9);
  for (const [x, y, r] of [[60, 222, -20], [124, 226, 30], [18, 200, 10]] as const) {
    o += `<ellipse cx="${x}" cy="${y}" rx="7" ry="4" transform="rotate(${r} ${x} ${y})" fill="#6FAF42" stroke="#2F6A20" stroke-width="1"/>`;
  }
  return o;
}

function artLeather(): string {
  let o = shadow(100, 212, 84, 14);
  const roll = (x: number, y: number, w: number, h: number, tilt = 0) => `
    <g transform="rotate(${tilt} ${x + w / 2} ${y + h / 2})">
    <rect x="${x}" y="${y}" width="${w}" height="${h}" fill="url(#g-leather)" stroke="#3C2008" stroke-width="1.4"/>
    <ellipse cx="${x}" cy="${y + h / 2}" rx="${n(h * 0.17)}" ry="${n(h / 2)}" fill="#6B3E1C" stroke="#3C2008" stroke-width="1.4"/>
    <ellipse cx="${x + w}" cy="${y + h / 2}" rx="${n(h * 0.17)}" ry="${n(h / 2)}" fill="#C28A56" stroke="#3C2008" stroke-width="1.4"/>
    <path d="M${x + w - 2} ${y + h * 0.5} m0 -${n(h * 0.35)} q${n(h * 0.1)} ${n(h * 0.18)} 0 ${n(h * 0.35)} q-${n(h * 0.08)} -${n(h * 0.1)} 0 -${n(h * 0.16)}" fill="none" stroke="#6B3E1C" stroke-width="1.2"/>
    <ellipse cx="${x + w}" cy="${y + h / 2}" rx="${n(h * 0.09)}" ry="${n(h * 0.32)}" fill="none" stroke="#8A5428" stroke-width="1"/>
    <rect x="${x + w * 0.12}" y="${y}" width="${n(w * 0.1)}" height="${h}" fill="rgba(0,0,0,.18)"/>
    <rect x="${x + w * 0.62}" y="${y}" width="${n(w * 0.1)}" height="${h}" fill="rgba(0,0,0,.18)"/>
    <path d="M${x + 6} ${y + 5} H${x + w - 6}" stroke="#fff" stroke-width="2" opacity=".25" stroke-linecap="round"/>
    </g>`;
  o += roll(24, 150, 74, 30, -4) + roll(22, 118, 70, 30, 2) + roll(36, 86, 64, 28, -3);
  // bolsa
  o += `<path d="M96 132 H176 L180 214 Q138 224 94 214 Z" fill="url(#g-leather-v)" stroke="#3C2008" stroke-width="1.6" stroke-linejoin="round"/>`;
  o += `<path d="M96 132 H176 L180 168 Q138 186 94 168 Z" fill="#9A5E30" stroke="#3C2008" stroke-width="1.6" stroke-linejoin="round"/>`;
  o += `<path d="M102 138 H170 L173 163 Q138 178 99 163 Z" fill="none" stroke="#E8C48A" stroke-width="1" stroke-dasharray="3 2.4" opacity=".85"/>`;
  o += `<rect x="124" y="160" width="26" height="24" rx="3" fill="#7A4622" stroke="#3C2008" stroke-width="1.2"/>`;
  o += `<rect x="130" y="166" width="14" height="12" rx="2" fill="url(#g-brass)" stroke="#5A3A08" stroke-width="1"/><circle cx="137" cy="172" r="2" fill="#5A3A08"/>`;
  o += `<rect x="108" y="170" width="10" height="30" fill="#7A4622" stroke="#3C2008" stroke-width="1"/><rect x="156" y="170" width="10" height="30" fill="#7A4622" stroke="#3C2008" stroke-width="1"/>`;
  o += `<rect x="106" y="188" width="14" height="8" rx="1.5" fill="url(#g-brass)" stroke="#5A3A08" stroke-width="1"/><rect x="154" y="188" width="14" height="8" rx="1.5" fill="url(#g-brass)" stroke="#5A3A08" stroke-width="1"/>`;
  o += `<path d="M96 132 Q136 96 176 132" fill="none" stroke="#4E2D14" stroke-width="7" stroke-linecap="round"/><path d="M96 132 Q136 100 176 132" fill="none" stroke="#B27442" stroke-width="3" stroke-linecap="round"/>`;
  o += `<path d="M176 206 C188 212 186 226 170 226" fill="none" stroke="#4E2D14" stroke-width="4" stroke-linecap="round"/>`;
  return o;
}

function artCamel(): string {
  const leg = (x1: number, y1: number, x2: number, y2: number, x3: number, y3: number, w = 9) =>
    `<path d="M${x1} ${y1} L${x2} ${y2} L${x3} ${y3}" fill="none" stroke="#8A6234" stroke-width="${w + 2}" stroke-linecap="round" stroke-linejoin="round"/>
     <path d="M${x1} ${y1} L${x2} ${y2} L${x3} ${y3}" fill="none" stroke="url(#g-camel)" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  let o = shadow(104, 228, 74, 8);
  // patas de trás (mais escuras)
  o += leg(150, 160, 156, 196, 154, 226) + leg(136, 162, 138, 196, 134, 226);
  o += leg(106, 164, 108, 196, 104, 226, 8.5) + leg(90, 166, 86, 198, 90, 226, 8.5);
  // pescoço
  o += `<path d="M96 134 C80 122 70 100 58 84" fill="none" stroke="#8A6234" stroke-width="23" stroke-linecap="round"/>`;
  o += `<path d="M96 134 C80 122 70 100 58 84" fill="none" stroke="url(#g-camel)" stroke-width="20" stroke-linecap="round"/>`;
  // corpo + corcova
  o += `<ellipse cx="128" cy="138" rx="46" ry="29" fill="#8A6234"/><ellipse cx="128" cy="137" rx="44" ry="27" fill="url(#g-camel)"/>`;
  o += `<path d="M104 118 C104 86 118 72 130 74 C144 76 152 96 154 118 Z" fill="#8A6234"/><path d="M106 118 C106 90 118 76 130 78 C142 80 150 98 152 118 Z" fill="url(#g-camel)"/>`;
  o += `<path d="M168 118 C176 126 176 146 170 160" fill="none" stroke="#8A6234" stroke-width="4" stroke-linecap="round"/>`;
  o += `<path d="M172 128 C182 134 184 150 180 164" fill="none" stroke="#6B4A22" stroke-width="3" stroke-linecap="round"/><circle cx="180" cy="168" r="4" fill="#6B4A22"/>`;
  // cabeça
  o += `<g transform="rotate(-18 52 80)"><ellipse cx="50" cy="80" rx="18" ry="11" fill="#8A6234"/><ellipse cx="50" cy="79" rx="16.5" ry="9.5" fill="url(#g-camel)"/><ellipse cx="38" cy="84" rx="9" ry="7" fill="#D9B27A" stroke="#8A6234" stroke-width="1"/><circle cx="35" cy="83" r="1.3" fill="#4A2E12"/></g>`;
  o += `<circle cx="52" cy="75" r="2.6" fill="#2A1A0A"/><circle cx="51.2" cy="74.2" r=".9" fill="#fff"/>`;
  o += `<ellipse cx="66" cy="68" rx="3.2" ry="6.5" transform="rotate(20 66 68)" fill="#B88C54" stroke="#8A6234" stroke-width="1"/>`;
  o += `<path d="M30 80 C40 70 56 68 66 74" fill="none" stroke="#B3202E" stroke-width="2.4"/><path d="M44 72 L46 90" stroke="#B3202E" stroke-width="2"/><circle cx="46" cy="92" r="2.4" fill="#E2B33A"/>`;
  // manta/sela
  o += `<path d="M104 98 C114 90 142 90 152 100 L158 150 C140 160 116 160 100 152 Z" fill="#B3202E" stroke="#4A0C14" stroke-width="1.4"/>`;
  o += `<path d="M106 108 H154 M108 120 H156 M108 132 H157" stroke="#E2B33A" stroke-width="2"/>`;
  for (let i = 0; i < 6; i++) {
    const x = 112 + i * 8;
    o += `<path d="M${x} 112 l4 4 l-4 4 l-4 -4 z" fill="#1E7A74" stroke="#E2B33A" stroke-width=".7"/>`;
    o += `<path d="M${x} 124 l4 4 l-4 4 l-4 -4 z" fill="#E2B33A" opacity=".85"/>`;
  }
  o += `<path d="M100 152 C116 160 140 160 158 150" fill="none" stroke="#E2B33A" stroke-width="3"/>`;
  for (let i = 0; i < 9; i++) {
    const x = 104 + i * 6;
    o += `<path d="M${x} 155 v10" stroke="#E2B33A" stroke-width="1.8" stroke-linecap="round"/><circle cx="${x}" cy="166" r="1.6" fill="#B3202E"/>`;
  }
  o += `<ellipse cx="130" cy="86" rx="14" ry="9" fill="#1E7A74" stroke="#E2B33A" stroke-width="1.4"/><circle cx="130" cy="82" r="3" fill="#E2B33A"/>`;
  o += `<path d="M118 88 q12 -6 24 0" stroke="#E2B33A" stroke-width="1" fill="none"/>`;
  return o;
}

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

function artPeacock(): string {
  let o = '';
  // mandala de fundo
  for (let i = 0; i < 16; i++) {
    const a = (i * 360) / 16;
    o += `<path d="M100 150 L100 62" stroke="#9C6330" stroke-width="1" opacity=".28" transform="rotate(${a} 100 150)"/><ellipse cx="100" cy="82" rx="3.5" ry="9" fill="#B98822" opacity=".18" transform="rotate(${a} 100 150)"/>`;
  }
  o += `<circle cx="100" cy="150" r="74" fill="none" stroke="#9C6330" stroke-width="1.2" opacity=".35"/><circle cx="100" cy="150" r="58" fill="none" stroke="#9C6330" stroke-width=".8" opacity=".3"/>`;
  // pedestal
  o += shadow(100, 266, 52, 8);
  o += `<polygon points="60,266 140,266 134,254 66,254" fill="#7C7C76" stroke="#3E3E3A" stroke-width="1.2"/>`;
  o += `<polygon points="66,254 134,254 128,244 72,244" fill="url(#g-stone)" stroke="#3E3E3A" stroke-width="1.2"/>`;
  o += `<polygon points="76,244 124,244 120,196 82,196" fill="url(#g-stone)" stroke="#3E3E3A" stroke-width="1.4"/>`;
  o += `<polygon points="82,196 120,196 116,190 86,190" fill="#D8D7CF" stroke="#3E3E3A" stroke-width="1"/>`;
  o += `<path d="M90 206 L94 238 M108 204 L104 236" stroke="#6F6F6A" stroke-width="1" opacity=".6"/>`;
  // cauda caindo à direita
  o += `<path d="M108 178 C126 186 142 204 150 226" fill="none" stroke="#1B6B44" stroke-width="3" stroke-linecap="round"/>`;
  o += peacockFan(108, 178, 60, 11, 92, 26);
  o += peacockFan(108, 178, 46, 7, 56, 30);
  // corpo
  o += `<ellipse cx="98" cy="170" rx="30" ry="20" transform="rotate(-18 98 170)" fill="url(#g-peacock)" stroke="#07204A" stroke-width="1.6"/>`;
  o += `<path d="M82 172 q10 10 28 4 M86 162 q10 8 26 2" stroke="#6FD0E8" stroke-width="1.4" fill="none" opacity=".7"/>`;
  for (let i = 0; i < 7; i++) o += `<path d="M${80 + i * 5} ${176 + (i % 2) * 4} q3 4 6 0" stroke="#0B3A7A" stroke-width="1" fill="none" opacity=".7"/>`;
  // asa
  o += `<path d="M96 160 C112 156 124 168 122 182 C110 184 98 176 96 160 Z" fill="#E2B33A" stroke="#7C560C" stroke-width="1" opacity=".95"/><path d="M104 164 C112 166 116 172 116 178" stroke="#1E6FB8" stroke-width="2" fill="none"/>`;
  // pescoço
  o += `<path d="M82 158 C66 150 58 130 70 112 C76 102 74 92 70 84" fill="none" stroke="#07204A" stroke-width="16" stroke-linecap="round"/>`;
  o += `<path d="M82 158 C66 150 58 130 70 112 C76 102 74 92 70 84" fill="none" stroke="url(#g-peacock)" stroke-width="13" stroke-linecap="round"/>`;
  o += `<path d="M74 140 q6 -4 10 2 M66 124 q7 -4 11 1 M68 108 q6 -4 10 1" stroke="#6FD0E8" stroke-width="1.2" fill="none" opacity=".7"/>`;
  // cabeça e crista
  o += `<ellipse cx="68" cy="80" rx="9" ry="7" fill="#1E6FB8" stroke="#07204A" stroke-width="1.2"/>`;
  o += `<path d="M60 80 L48 84 L60 84 Z" fill="#E2B33A" stroke="#7C560C" stroke-width=".8"/>`;
  o += `<circle cx="66" cy="78" r="1.8" fill="#0A1A3A"/><path d="M60 73 q6 -3 12 0" stroke="#fff" stroke-width="1.2" fill="none"/>`;
  for (let i = 0; i < 5; i++) {
    const a = -100 + i * 14;
    o += `<g transform="rotate(${a} 70 74)"><path d="M70 74 L70 56" stroke="#0B3A7A" stroke-width="1"/><circle cx="70" cy="54" r="2.6" fill="#2AA6C9" stroke="#07204A" stroke-width=".6"/></g>`;
  }
  // pernas
  o += `<path d="M94 188 L92 196 M104 187 L106 196" stroke="#6B4A22" stroke-width="2.4" stroke-linecap="round"/>`;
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
const ART: Record<GoodId, () => string> = {
  diamond: artDiamond, gold: artGold, silver: artSilver, cloth: artCloth, spice: artSpice, leather: artLeather,
};

function cardSymbol(id: GoodId): string {
  return symbol(`c-${id}`, frame() + `<g transform="translate(0 -4)">${ART[id]()}</g>` + indexBadge(id, COLORS[id]) + ribbon(NAMES[id], COLORS[id]));
}

/* ---------- fichas ---------- */
const ICON: Record<GoodId | 'camel' | 'bag', string> = {
  diamond: gem(50, 50, 20, RUBY),
  gold: `<g transform="translate(-4 -2)">${ingot(30, 44, 36, 14)}${ingot(40, 30, 30, 14)}</g>`,
  silver: `<ellipse cx="50" cy="56" rx="22" ry="9" fill="url(#g-silver)" stroke="#4F5863" stroke-width="1.2"/><path d="M38 28 C37 44 42 52 50 54 C58 52 63 44 62 28 Z" fill="url(#g-silver)" stroke="#4F5863" stroke-width="1.4"/><ellipse cx="50" cy="28" rx="12" ry="3.4" fill="url(#g-silver-d)"/>`,
  cloth: `<path d="M24 62 Q38 50 50 58 Q64 66 76 54 L76 70 Q64 80 50 72 Q38 64 24 76 Z" fill="url(#g-crimson-cloth)" stroke="#2A0F3A" stroke-width="1.2"/><path d="M28 44 Q40 34 52 42 Q64 50 74 40 L74 56 Q64 66 52 58 Q40 50 28 60 Z" fill="url(#g-purple)" stroke="#2A0F3A" stroke-width="1.2"/>`,
  spice: `<path d="M26 46 Q28 70 50 70 Q72 70 74 46 Z" fill="url(#g-brass)" stroke="#5A3A08" stroke-width="1.2"/><ellipse cx="50" cy="46" rx="24" ry="7" fill="#7A540F" stroke="#5A3A08" stroke-width="1"/><ellipse cx="50" cy="42" rx="18" ry="9" fill="#F0A81C"/><circle cx="44" cy="40" r="2" fill="#FFC93A"/><circle cx="54" cy="43" r="2" fill="#D88A0E"/>`,
  leather: `<rect x="26" y="36" width="42" height="26" fill="url(#g-leather)" stroke="#3C2008" stroke-width="1.2"/><ellipse cx="26" cy="49" rx="5" ry="13" fill="#6B3E1C" stroke="#3C2008" stroke-width="1.2"/><ellipse cx="68" cy="49" rx="5" ry="13" fill="#C28A56" stroke="#3C2008" stroke-width="1.2"/>`,
  camel: `<g transform="translate(50 52) scale(.32) translate(-110 -130)">${artCamel()}</g>`,
  bag: `<path d="M38 36 C42 28 58 28 62 36 L70 66 Q50 76 30 66 Z" fill="url(#g-leather-v)" stroke="#3C2008" stroke-width="1.4"/><path d="M40 36 H60" stroke="#E2B33A" stroke-width="3" stroke-linecap="round"/><circle cx="50" cy="54" r="8" fill="url(#g-gold)" stroke="#7C560C" stroke-width="1"/><text x="50" y="58" text-anchor="middle" font-family="${SERIF}" font-weight="700" font-size="11" fill="#7C560C">₹</text>`,
};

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
    s += cardSymbol(id);
    s += ring(COLORS[id], `tk-${id}`);
    s += symbol(`ic-${id}`, ICON[id], '0 0 100 100');
  }
  s += symbol('c-camel', frame() + `<g transform="translate(0 -6)">${artCamel()}</g>` + indexBadge('camel', '#B58A4A') + ribbon('Camelo', '#B58A4A'));
  s += symbol('c-back', frame(true) + artPeacock() + `<path d="M100 28 l6 8 l-6 8 l-6 -8 z" fill="#E2B33A" stroke="#7C560C" stroke-width=".8"/>` + `<path d="M100 272 l6 -8 l-6 -8 l-6 8 z" fill="#E2B33A" stroke="#7C560C" stroke-width=".8"/>`);
  s += ring('#B58A4A', 'tk-camel') + symbol('ic-camel', ICON.camel, '0 0 100 100');
  s += ring('#7B431D', 'tk-bonus') + symbol('ic-bag', ICON.bag, '0 0 100 100');
  s += symbol('seal', wax(), '0 0 100 100');
  s += symbol('seal-empty', `<circle cx="50" cy="50" r="44" fill="rgba(60,30,10,.25)" stroke="#E2B33A" stroke-width="3" stroke-dasharray="5 4" opacity=".95"/>`, '0 0 100 100');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false">${s}</svg>`;
}

/* ---------- peças prontas para o DOM ---------- */
export function cardSvg(kind: GoodId | 'camel' | 'back'): string {
  return `<svg class="card-art" viewBox="0 0 200 300" preserveAspectRatio="xMidYMid meet" aria-hidden="true"><use href="#c-${kind}"/></svg>`;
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
