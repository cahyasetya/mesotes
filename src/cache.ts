// A tiny cache in the browser's localStorage (survives page reloads).
// Used for the free public servers (Overpass, OSRM): their docs ask apps
// not to send the same request again and again.

type CacheEntry<T> = { savedAt: number; value: T };

// Get a saved value, or null if there is none or it's older than `maxAgeMs`.
// <T> means "any type": the caller says what type it expects back.
export function readCache<T>(key: string, maxAgeMs: number): T | null {
  try {
    const text = localStorage.getItem(key);
    if (!text) return null;

    const entry: CacheEntry<T> = JSON.parse(text);
    if (Date.now() - entry.savedAt > maxAgeMs) return null; // too old
    return entry.value;
  } catch {
    return null; // storage blocked or broken entry: just ask the server
  }
}

export function writeCache<T>(key: string, value: T): void {
  try {
    const entry: CacheEntry<T> = { savedAt: Date.now(), value };
    localStorage.setItem(key, JSON.stringify(entry));
  } catch {
    // storage full or blocked: not a problem, we just won't cache
  }
}
