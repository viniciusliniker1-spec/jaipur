import { writeFileSync } from 'node:fs';
import { bonusToken, camelToken, cardSvg, goodsToken, sealSvg, sprite, iconSvg } from '../src/art';
import { GOOD_IDS } from '../src/data';

const cards = [...GOOD_IDS, 'camel', 'back'] as const;
const html = `<!doctype html><meta charset=utf-8><body style="margin:0;background:#2a1a10;padding:12px;font-family:serif">
${sprite()}
<div style="display:flex;flex-wrap:wrap;gap:10px;width:1000px">
${cards.map((c) => `<div style="width:230px">${cardSvg(c)}</div>`).join('')}
</div>
<div style="display:flex;gap:10px;margin-top:10px;width:1000px;flex-wrap:wrap">
${GOOD_IDS.map((g) => `<div style="width:70px">${goodsToken(g, 5)}</div>`).join('')}
${GOOD_IDS.map((g) => `<div style="width:70px">${goodsToken(g, 7, true)}</div>`).join('')}
<div style="width:70px">${camelToken()}</div>
<div style="width:70px">${bonusToken(3)}</div><div style="width:70px">${bonusToken(5)}</div><div style="width:70px">${bonusToken(4, 6)}</div>
<div style="width:70px">${sealSvg(true)}</div><div style="width:70px">${sealSvg(false)}</div>
<div style="width:120px">${iconSvg(false)}</div>
</div>`;
writeFileSync('/tmp/art.html', html);
