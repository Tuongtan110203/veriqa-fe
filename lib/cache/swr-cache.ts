/** Lightweight in-memory Stale-While-Revalidate cache with in-flight request deduplication. */

type Entry<T> = {
  data: T;
  updatedAt: number;
};

const store = new Map<string, Entry<unknown>>();
const inflight = new Map<string, Promise<unknown>>();
const listeners = new Map<string, Set<() => void>>();

function notify(key: string) {
  const subs = listeners.get(key);
  if (!subs) return;
  for (const cb of subs) cb();
}

export function getCached<T>(key: string): T | undefined {
  return store.get(key)?.data as T | undefined;
}

export function getCachedEntry<T>(key: string): Entry<T> | undefined {
  return store.get(key) as Entry<T> | undefined;
}

export function setCached<T>(key: string, data: T): void {
  store.set(key, { data, updatedAt: Date.now() });
  notify(key);
}

export function invalidateCache(prefix: string): void {
  for (const k of Array.from(store.keys())) {
    if (k === prefix || k.startsWith(prefix)) {
      store.delete(k);
      notify(k);
    }
  }
}

export function subscribeCache(key: string, cb: () => void): () => void {
  let set = listeners.get(key);
  if (!set) {
    set = new Set();
    listeners.set(key, set);
  }
  set.add(cb);
  return () => {
    set?.delete(cb);
    if (set?.size === 0) listeners.delete(key);
  };
}

/** Deduplicates concurrent fetches for the same cache key and stores the latest result. */
export async function fetchCached<T>(
  key: string,
  fetcher: () => Promise<T>,
  opts?: { force?: boolean; staleTimeMs?: number },
): Promise<T> {
  const existing = store.get(key) as Entry<T> | undefined;
  if (
    !opts?.force &&
    existing &&
    opts?.staleTimeMs !== undefined &&
    Date.now() - existing.updatedAt < opts.staleTimeMs
  ) {
    return existing.data;
  }

  const running = inflight.get(key) as Promise<T> | undefined;
  if (running) return running;

  const p = fetcher()
    .then((data) => {
      setCached(key, data);
      return data;
    })
    .finally(() => {
      inflight.delete(key);
    });

  inflight.set(key, p);
  return p;
}
