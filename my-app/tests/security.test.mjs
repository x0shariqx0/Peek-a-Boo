import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  enforceRateLimit,
  rateLimitHeaders,
} from "../lib/security/rate-limit.js";

describe("Security Library - Rate Limiter", () => {
  function makeMockRequest(ip) {
    const headers = new Map();
    if (ip) {
      headers.set("x-forwarded-for", ip);
    }
    return {
      headers: {
        get: (key) => headers.get(key.toLowerCase()) || null,
      },
    };
  }

  it("should allow initial requests within limit", () => {
    const req = makeMockRequest("10.0.0.1");
    const result = enforceRateLimit(req, "test:initial", {
      maxAttempts: 3,
      windowMs: 60000,
    });

    assert.equal(result.limited, false);
    assert.equal(result.remaining, 2);
    assert.ok(result.retryAfterSeconds > 0);
  });

  it("should block requests when exceeding max attempts", () => {
    const ip = "10.0.0.2";
    const scope = "test:blocking";
    const req = makeMockRequest(ip);

    // Attempt 1: remaining 1
    const r1 = enforceRateLimit(req, scope, { maxAttempts: 2, windowMs: 60000 });
    assert.equal(r1.limited, false);
    assert.equal(r1.remaining, 1);

    // Attempt 2: remaining 0
    const r2 = enforceRateLimit(req, scope, { maxAttempts: 2, windowMs: 60000 });
    assert.equal(r2.limited, false);
    assert.equal(r2.remaining, 0);

    // Attempt 3: blocked!
    const r3 = enforceRateLimit(req, scope, { maxAttempts: 2, windowMs: 60000 });
    assert.equal(r3.limited, true);
    assert.equal(r3.remaining, 0);
  });

  it("should generate appropriate rate limit headers", () => {
    const headers = rateLimitHeaders({
      remaining: 5,
      retryAfterSeconds: 30,
    });

    assert.equal(headers["X-RateLimit-Remaining"], "5");
    assert.equal(headers["Retry-After"], "30");
  });
});

