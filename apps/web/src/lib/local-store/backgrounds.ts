"use client";

/**
 * Background image blobs for the local (guest) project, in IndexedDB. Guests store nothing on the
 * server, so a card's `backgroundKey` points at a blob here and resolves to an object URL for display.
 */
const DB_NAME = "nimantran";
const STORE = "backgrounds";

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error("IndexedDB open failed"));
  });
}

async function run<T>(
  mode: IDBTransactionMode,
  op: (store: IDBObjectStore) => IDBRequest<T>,
): Promise<T> {
  const db = await openDb();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const req = op(tx.objectStore(STORE));
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error ?? new Error("IndexedDB request failed"));
    });
  } finally {
    db.close();
  }
}

export function putBlob(key: string, blob: Blob): Promise<IDBValidKey> {
  return run("readwrite", (s) => s.put(blob, key));
}

export function getBlob(key: string): Promise<Blob | undefined> {
  return run("readonly", (s) => s.get(key) as IDBRequest<Blob | undefined>);
}

export function deleteBlob(key: string): Promise<undefined> {
  return run("readwrite", (s) => s.delete(key) as unknown as IDBRequest<undefined>);
}

// Object URLs are cached per key so repeated reads (re-renders) don't leak new URLs.
const urlCache = new Map<string, string>();

export async function objectUrl(key: string): Promise<string | null> {
  const cached = urlCache.get(key);
  if (cached) return cached;
  const blob = await getBlob(key);
  if (!blob) return null;
  const url = URL.createObjectURL(blob);
  urlCache.set(key, url);
  return url;
}

export function clearUrlCache(): void {
  for (const url of urlCache.values()) URL.revokeObjectURL(url);
  urlCache.clear();
}
