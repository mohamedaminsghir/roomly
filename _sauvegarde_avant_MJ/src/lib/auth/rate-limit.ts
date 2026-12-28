/**
 * Minimal in-memory login rate limiter.
 * Protects against brute-force on a single-instance deployment.
 * For multi-instance production, swap for Redis — see README.
 */

type Entry = { count: number; lockedUntil: number };

const MAX_ATTEMPTS = 5;
const LOCK_MS = 10 * 60 * 1000; // 10 minutes

const store = new Map<string, Entry>();

export function loginAttemptsLeft(key: string): number {
  const entry = store.get(key);
  if (!entry) return MAX_ATTEMPTS;
  if (entry.lockedUntil > Date.now()) return 0;
  return Math.max(0, MAX_ATTEMPTS - entry.count);
}

export function isLoginLocked(key: string): boolean {
  const entry = store.get(key);
  return !!entry && entry.lockedUntil > Date.now();
}

export function registerFailedLogin(key: string): void {
  const entry = store.get(key) ?? { count: 0, lockedUntil: 0 };
  if (entry.lockedUntil > Date.now()) return;
  entry.count += 1;
  if (entry.count >= MAX_ATTEMPTS) {
    entry.lockedUntil = Date.now() + LOCK_MS;
    entry.count = 0; // reset counter after locking
  }
  store.set(key, entry);
}

export function resetLoginAttempts(key: string): void {
  store.delete(key);
}

/** Periodically drop stale entries so the map never grows unbounded. */
if (typeof setInterval === "function") {
  const timer = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of store) {
      if (entry.lockedUntil < now && entry.count === 0) store.delete(key);
    }
  }, 15 * 60 * 1000);
  if (typeof timer === "object" && "unref" in timer) timer.unref();
}
