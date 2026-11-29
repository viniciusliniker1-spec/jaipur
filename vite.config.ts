import { createHash } from 'node:crypto';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';
import { transform } from 'esbuild';
import { defineConfig, type Plugin } from 'vite';

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

/** Emite sw.js com a lista de precache (bundle + public/) e uma versão derivada do conteúdo. */
function serviceWorker(): Plugin {
  return {
    name: 'jaipur-sw',
    apply: 'build',
    async generateBundle(_opts, bundle) {
      const pub = walk('public').filter((f) => !f.endsWith('sw.js'));
      const files = new Set<string>(['./', './index.html']);
      const hash = createHash('sha1');
      for (const [name, chunk] of Object.entries(bundle)) {
        files.add(`./${name}`);
        hash.update(name);
        hash.update(chunk.type === 'chunk' ? chunk.code : String(chunk.source));
      }
      for (const f of pub) {
        files.add(`./${relative('public', f)}`);
        hash.update(readFileSync(f));
      }
      const version = hash.digest('hex').slice(0, 10);
      const src = readFileSync('src/sw.ts', 'utf8');
      const { code } = await transform(src, {
        loader: 'ts', target: 'es2020', minify: true,
        define: { __VERSION__: JSON.stringify(version), __PRECACHE__: JSON.stringify([...files]) },
      });
      this.emitFile({ type: 'asset', fileName: 'sw.js', source: code });
    },
  };
}

export default defineConfig({
  base: './',
  plugins: [serviceWorker()],
  build: { target: 'es2020', sourcemap: false, assetsInlineLimit: 0 },
  test: { include: ['tests/**/*.test.ts'] },
} as Parameters<typeof defineConfig>[0]);
