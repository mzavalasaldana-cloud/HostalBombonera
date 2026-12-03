/**
 * Limitador de intentos de inicio de sesión en memoria (SPEC §11).
 * Sin dependencias externas ni servicios de pago.
 */

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfterSeconds: number;
}

interface AttemptBucket {
  count: number;
  resetAt: number;
}

const DEFAULT_MAX_ATTEMPTS = 5;
const DEFAULT_WINDOW_MS = 15 * 60 * 1000; // 15 minutos

const globalForRateLimit = globalThis as unknown as {
  __loginAttempts?: Map<string, AttemptBucket>;
};

function getStore(): Map<string, AttemptBucket> {
  if (!globalForRateLimit.__loginAttempts) {
    globalForRateLimit.__loginAttempts = new Map<string, AttemptBucket>();
  }
  return globalForRateLimit.__loginAttempts;
}

export function checkLoginRateLimit(
  key: string,
  now: number = Date.now(),
  maxAttempts: number = DEFAULT_MAX_ATTEMPTS
): RateLimitResult {
  const store = getStore();
  const bucket = store.get(key);

  if (!bucket || now >= bucket.resetAt) {
    return {
      allowed: true,
      remaining: maxAttempts,
      retryAfterSeconds: 0,
    };
  }

  if (bucket.count >= maxAttempts) {
    return {
      allowed: false,
      remaining: 0,
      retryAfterSeconds: Math.max(1, Math.ceil((bucket.resetAt - now) / 1000)),
    };
  }

  return {
    allowed: true,
    remaining: Math.max(0, maxAttempts - bucket.count),
    retryAfterSeconds: 0,
  };
}

export function recordFailedLoginAttempt(
  key: string,
  now: number = Date.now(),
  maxAttempts: number = DEFAULT_MAX_ATTEMPTS,
  windowMs: number = DEFAULT_WINDOW_MS
): RateLimitResult {
  const store = getStore();
  const existing = store.get(key);

  if (!existing || now >= existing.resetAt) {
    const bucket: AttemptBucket = { count: 1, resetAt: now + windowMs };
    store.set(key, bucket);
    return {
      allowed: 1 < maxAttempts,
      remaining: Math.max(0, maxAttempts - 1),
      retryAfterSeconds: 0,
    };
  }

  existing.count += 1;
  store.set(key, existing);

  const allowed = existing.count < maxAttempts;
  return {
    allowed,
    remaining: Math.max(0, maxAttempts - existing.count),
    retryAfterSeconds: allowed
      ? 0
      : Math.max(1, Math.ceil((existing.resetAt - now) / 1000)),
  };
}

export function clearLoginAttempts(key: string): void {
  getStore().delete(key);
}

export function resetAllLoginAttempts(): void {
  getStore().clear();
}
