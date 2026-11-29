/// Service worker — precache do app shell + cache-first. Compilado e preenchido por vite.config.ts.
declare const __VERSION__: string;
declare const __PRECACHE__: string[];

interface ExtEvent extends Event { waitUntil(p: Promise<unknown>): void }
interface FetchEv extends ExtEvent { request: Request; respondWith(r: Promise<Response> | Response): void }
interface SW {
  registration: { scope: string };
  clients: { claim(): Promise<void> };
  skipWaiting(): Promise<void>;
  addEventListener(t: 'install' | 'activate', fn: (e: ExtEvent) => void): void;
  addEventListener(t: 'fetch', fn: (e: FetchEv) => void): void;
  addEventListener(t: 'message', fn: (e: Event & { data?: unknown }) => void): void;
}
const sw = self as unknown as SW;

const CACHE = `jaipur-${__VERSION__}`;
const scope = sw.registration.scope;
const abs = (u: string) => new URL(u, scope).href;
const SHELL = abs('./index.html');

sw.addEventListener('install', (e) => {
  e.waitUntil(
    caches.open(CACHE)
      .then((c) => c.addAll(__PRECACHE__.map((u) => new Request(abs(u), { cache: 'reload' }))))
      .then(() => sw.skipWaiting()),
  );
});

sw.addEventListener('activate', (e) => {
  e.waitUntil(
    caches.keys()
      .then((keys) => Promise.all(keys.filter((k) => k.startsWith('jaipur-') && k !== CACHE).map((k) => caches.delete(k))))
      .then(() => sw.clients.claim()),
  );
});

sw.addEventListener('fetch', (e) => {
  const req = e.request;
  if (req.method !== 'GET') return;
  const url = new URL(req.url);
  if (url.origin !== new URL(scope).origin) return;

  if (req.mode === 'navigate') {
    e.respondWith(
      caches.match(SHELL).then((hit) => hit ?? fetch(req)).catch(() => caches.match(SHELL).then((h) => h ?? Response.error())),
    );
    return;
  }
  e.respondWith(
    caches.match(req).then((hit) => {
      if (hit) return hit;
      return fetch(req).then((res) => {
        if (res.ok && res.type === 'basic') {
          const copy = res.clone();
          void caches.open(CACHE).then((c) => c.put(req, copy));
        }
        return res;
      });
    }),
  );
});
