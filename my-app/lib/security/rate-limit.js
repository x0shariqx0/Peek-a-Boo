const DEFAULT_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const DEFAULT_MAX_ATTEMPTS = 10;

// S7: the store is per process and bounded. Keys can include attacker-chosen
// e-mails, so expired buckets are swept and, past MAX_KEYS, the oldest
// buckets are dropped (a Map iterates in insertion order).
const MAX_KEYS = 20000;
const SWEEP_EVERY = 500;

const globalForRateLimit = globalThis;
const rateLimitStore =
  globalForRateLimit.__authRateLimitStore ||
  (globalForRateLimit.__authRateLimitStore = new Map());
let writesSinceSweep = 0;

function storeBucket(key, bucket) {
  rateLimitStore.delete(key);
  rateLimitStore.set(key, bucket);
  writesSinceSweep += 1;
  if (writesSinceSweep < SWEEP_EVERY && rateLimitStore.size <= MAX_KEYS) return;
  writesSinceSweep = 0;
  const now = Date.now();
  for (const [k, v] of rateLimitStore) {
    if (now >= v.resetAt) rateLimitStore.delete(k);
  }
  for (const k of rateLimitStore.keys()) {
    if (rateLimitStore.size <= MAX_KEYS) break;
    rateLimitStore.delete(k);
  }
}

/** Is this bucket over its limit? Does not count an attempt. */
export function peekLimit(key, { maxAttempts = DEFAULT_MAX_ATTEMPTS } = {}) {
  const now = Date.now();
  const current = rateLimitStore.get(key);
  if (!current || now >= current.resetAt || current.count < maxAttempts) {
    return { limited: false, remaining: maxAttempts - (current && now < current.resetAt ? current.count : 0), retryAfterSeconds: 0 };
  }
  return {
    limited: true,
    remaining: 0,
    retryAfterSeconds: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
  };
}

/** Count one attempt (for example a failed login) against a bucket. */
export function recordAttempt(key, { windowMs = DEFAULT_WINDOW_MS } = {}) {
  const now = Date.now();
  const current = rateLimitStore.get(key);
  if (!current || now >= current.resetAt) {
    storeBucket(key, { count: 1, resetAt: now + windowMs });
  } else {
    current.count += 1;
  }
}

export function clearLimit(key) {
  rateLimitStore.delete(key);
}

/**
 * The client address for rate limiting (D4). X-Forwarded-For is client
 * controlled unless a trusted proxy rewrites it, so it is used only when
 * TRUSTED_PROXY_COUNT (the number of proxies in front of the app) is set.
 * The client address is then the entry that the outermost trusted proxy
 * appended. Without trusted proxies every caller is "direct": callers must
 * then add their own key (user id, account e-mail) to the scope.
 */
export function clientIp(request) {
  const trusted = Number.parseInt(process.env.TRUSTED_PROXY_COUNT || "0", 10);
  if (!Number.isFinite(trusted) || trusted <= 0) {
    return "direct";
  }
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (!forwardedFor) {
    return "direct";
  }
  const hops = forwardedFor.split(",").map((h) => h.trim()).filter(Boolean);
  // The last `trusted` entries were appended by our proxies; the one just
  // before the innermost of them is the client as seen by the outermost proxy.
  const index = hops.length - trusted;
  return index >= 0 && hops[index] ? hops[index] : "direct";
}

/**
 * @param {Request} request
 * @param {string} scope
 * @param {{maxAttempts?: number, windowMs?: number, key?: string}} [options]
 *   `key` (for example the user id) is added to the bucket key. Prefer it:
 *   it cannot be spoofed with headers.
 */
export function enforceRateLimit(
  request,
  scope,
  { maxAttempts = DEFAULT_MAX_ATTEMPTS, windowMs = DEFAULT_WINDOW_MS, key: extraKey = null } = {}
) {
  const now = Date.now();
  const ip = clientIp(request);
  const key = extraKey ? `${scope}:${extraKey}:${ip}` : `${scope}:${ip}`;
  const current = rateLimitStore.get(key);

  if (!current || now >= current.resetAt) {
    const resetAt = now + windowMs;
    storeBucket(key, { count: 1, resetAt });
    return {
      limited: false,
      remaining: maxAttempts - 1,
      retryAfterSeconds: Math.ceil(windowMs / 1000),
    };
  }

  if (current.count >= maxAttempts) {
    const retryAfterSeconds = Math.max(
      1,
      Math.ceil((current.resetAt - now) / 1000)
    );

    return {
      limited: true,
      remaining: 0,
      retryAfterSeconds,
    };
  }

  current.count += 1;

  return {
    limited: false,
    remaining: maxAttempts - current.count,
    retryAfterSeconds: Math.max(1, Math.ceil((current.resetAt - now) / 1000)),
  };
}

export function rateLimitHeaders(rateLimitResult) {
  return {
    "Retry-After": String(rateLimitResult.retryAfterSeconds),
    "X-RateLimit-Remaining": String(rateLimitResult.remaining),
  };
}

