/** Persistência 100% local em IndexedDB (com fallback em memória se indisponível). */
const DB_NAME = 'jaipur';
const STORE = 'kv';
const mem = new Map<string, unknown>();
let dbPromise: Promise<IDBDatabase | null> | null = null;

function open(): Promise<IDBDatabase | null> {
  if (dbPromise) return dbPromise;
  dbPromise = new Promise((resolve) => {
    try {
      if (typeof indexedDB === 'undefined') return resolve(null);
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(STORE)) req.result.createObjectStore(STORE);
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
  return dbPromise;
}

function wrap<T>(req: IDBRequest<T>): Promise<T> {
  return new Promise((res, rej) => {
    req.onsuccess = () => res(req.result);
    req.onerror = () => rej(req.error);
  });
}

export async function kvGet<T>(key: string): Promise<T | undefined> {
  const db = await open();
  if (!db) return mem.get(key) as T | undefined;
  try {
    const tx = db.transaction(STORE, 'readonly');
    return (await wrap(tx.objectStore(STORE).get(key))) as T | undefined;
  } catch {
    return mem.get(key) as T | undefined;
  }
}

export async function kvSet(key: string, value: unknown): Promise<void> {
  mem.set(key, value);
  const db = await open();
  if (!db) return;
  try {
    const tx = db.transaction(STORE, 'readwrite');
    await wrap(tx.objectStore(STORE).put(value, key));
  } catch {
    /* sem espaço / modo privado: segue só em memória */
  }
}

export async function kvDel(key: string): Promise<void> {
  mem.delete(key);
  const db = await open();
  if (!db) return;
  try {
    const tx = db.transaction(STORE, 'readwrite');
    await wrap(tx.objectStore(STORE).delete(key));
  } catch {
    /* ignora */
  }
}
