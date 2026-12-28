/**
 * Minimal in-memory rate limiters for login protection.
 * Two layers:
 *   - per-account  : 5 failures  -> 10 min lock (one email)
 *   - per-IP (net) : 30 failures -> 15 min lock (one origin) — stops password
 *     spraying across many accounts from a single origin.
 * For multi-instance production, swap for Redis — see README.
 * Entries self-expire so the map never grows unbounded.
 */

type Entry = { count: number; lockedUntil: number; updatedAt: number };

const store = new Map<string, Entry>();

type Limiter = {
  isLocked(key: string): boolean;
  registerFailure(key: string): void;
  reset(key: string): void;
};

function makeLimiter(prefix: string, maxAttempts: number, lockMs: number): Limiter {
  const k = (key: string) => `${prefix}:${key}`;
  return {
    isLocked(key: string) {
      const entry = store.get(k(key));
      return !!entry && entry.lockedUntil > Date.now();
    },
    registerFailure(key: string) {
      const id = k(key);
      const entry = store.get(id) ?? { count: 0, lockedUntil: 0, updatedAt: Date.now() };
      if (entry.lockedUntil > Date.now()) return;
      entry.count += 1;
      entry.updatedAt = Date.now();
      if (entry.count >= maxAttempts) {
        entry.lockedUntil = Date.now() + lockMs;
        entry.count = 0; // reset counter after locking
      }
      store.set(id, entry);
    },
    reset(key: string) {
      store.delete(k(key));
    },
  };
}

/** Per-account limiter: 5 failures -> 10 min lock. */
export const loginAccountLimiter = makeLimiter("login-acct", 5, 10 * 60 * 1000);

/** Per-origin limiter: 30 failures -> 15 min lock (password-spray protection). */
export const loginIpLimiter = makeLimiter("login-ip", 30, 15 * 60 * 1000);

// Backwards-compatible helpers (kept for readability at call sites).
export const isLoginLocked = (email: string) => loginAccountLimiter.isLocked(email);
export const registerFailedLogin = (email: string) => loginAccountLimiter.registerFailure(email);
export const resetLoginAttempts = (email: string) => loginAccountLimiter.reset(email);

/** Periodically drop stale entries so the map never grows unbounded. */
if (typeof setInterval === "function") {
  const timer = setInterval(() => {
    const now = Date.now();
    for (const [key, entry] of store) {
      const idleMs = now - entry.updatedAt;
      if (entry.lockedUntil < now && idleMs > 15 * 60 * 1000) store.delete(key);
    }
  }, 15 * 60 * 1000);
  if (typeof timer === "object" && "unref" in timer) timer.unref();
}
