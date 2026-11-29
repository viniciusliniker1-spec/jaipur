# Jaipur — PWA offline para 2 jogadores (pass-and-play)

TypeScript estrito + Vite, DOM direto, zero dependências de runtime. Arte 100% SVG inline (`src/art.ts`).

- `npm install` · `npm run dev` · `npm run build` (typecheck + build + `sw.js` com precache) · `npm run preview`
- `npm test` — motor de regras (19 testes, inclui 150 partidas aleatórias com invariantes)
- `npm run icons` — regenera os ícones SVG/PNG a partir da arte
- `node scripts/e2e.mjs` — teste ponta a ponta no Chrome (após `npm run build`): partida completa, persistência, offline

Hospede a pasta `dist/` em qualquer servidor HTTPS (caminhos relativos, funciona em subpasta).
Estrutura: `engine.ts` (regras puras) · `app.ts` (estado/ações) · `views.ts` (`render(state)`) · `db.ts` (IndexedDB) · `sw.ts` (service worker).
