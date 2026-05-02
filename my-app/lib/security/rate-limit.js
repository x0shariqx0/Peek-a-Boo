const DEFAULT_WINDOW_MS = 10 * 60 * 1000; // 10 minutes
const DEFAULT_MAX_ATTEMPTS = 10;

const globalForRateLimit = globalThis;
const rateLimitStore =
  globalForRateLimit.__authRateLimitStore ||
  (globalForRateLimit.__authRateLimitStore = new Map());

function getClientIp(request) {
  const forwardedFor = request.headers.get("x-forwarded-for");
  if (forwardedFor) {
    const firstIp = forwardedFor.split(",")[0]?.trim();
    if (firstIp) {
      return firstIp;
    }
  }

  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) {
    return realIp;
  }

  return "unknown";
}

export function enforceRateLimit(
  request,
  scope,
  { maxAttempts = DEFAULT_MAX_ATTEMPTS, windowMs = DEFAULT_WINDOW_MS } = {}
) {
  const now = Date.now();
  const ip = getClientIp(request);
  const key = `${scope}:${ip}`;
  const current = rateLimitStore.get(key);

  if (!current || now >= current.resetAt) {
    const resetAt = now + windowMs;
    rateLimitStore.set(key, { count: 1, resetAt });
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
  rateLimitStore.set(key, current);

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

