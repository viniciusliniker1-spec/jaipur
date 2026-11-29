/** Gera os ícones do app (SVG + PNG) a partir da arte em src/art.ts. Rode: npm run icons */
import { mkdirSync, writeFileSync } from 'node:fs';
import sharp from 'sharp';
import { iconSvg } from '../src/art';

const out = new URL('../public/icons/', import.meta.url).pathname;
mkdirSync(out, { recursive: true });

const any = iconSvg(false);
const maskable = iconSvg(true);
writeFileSync(`${out}icon.svg`, any);
writeFileSync(`${out}icon-maskable.svg`, maskable);

const png = async (svg: string, size: number, file: string) =>
  sharp(Buffer.from(svg), { density: 384 }).resize(size, size).png({ compressionLevel: 9 }).toFile(`${out}${file}`);

await png(any, 192, 'icon-192.png');
await png(any, 512, 'icon-512.png');
await png(maskable, 512, 'icon-maskable-512.png');
await png(maskable, 180, 'apple-touch-icon.png'); // iOS aplica o próprio arredondamento
console.log('ícones gerados em public/icons');
