import crypto from "crypto";
import { promisify } from "util";

const JWT_ALG = "HS256";
const MIN_SECRET_LENGTH = 32;
const PBKDF2_ITERATIONS = 210000;
const pbkdf2Async = promisify(crypto.pbkdf2);

// S6: no fallback secret in any environment. Read on first use, so tests and
// scripts can set it before signing.
function requireJwtSecret() {
  const secret = process.env.JWT_SECRET?.trim() || "";
  if (secret.length < MIN_SECRET_LENGTH) {
    throw new Error(
      `JWT_SECRET must be set to at least ${MIN_SECRET_LENGTH} characters.`
    );
  }
  return secret;
}

function base64UrlEncode(input) {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function base64UrlDecode(input) {
  const normalized = input.replace(/-/g, "+").replace(/_/g, "/");
  const padded = normalized + "=".repeat((4 - (normalized.length % 4)) % 4);
  return Buffer.from(padded, "base64");
}

function signHmac(value) {
  const secret = requireJwtSecret();
  return crypto.createHmac("sha256", secret).update(value).digest();
}

export function hashPassword(password) {
  const iterations = PBKDF2_ITERATIONS;
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto
    .pbkdf2Sync(password, salt, iterations, 32, "sha256")
    .toString("hex");
  return `pbkdf2$${iterations}$${salt}$${hash}`;
}

export function verifyPassword(password, storedHash) {
  const [scheme, iterationStr, salt, expectedHash] = storedHash.split("$");
  if (scheme !== "pbkdf2" || !iterationStr || !salt || !expectedHash) {
    return false;
  }

  const iterations = Number(iterationStr);
  if (!Number.isInteger(iterations) || iterations < 100000) {
    return false;
  }

  const candidate = crypto
    .pbkdf2Sync(password, salt, iterations, 32, "sha256")
    .toString("hex");

  const expectedBuf = Buffer.from(expectedHash, "hex");
  const candidateBuf = Buffer.from(candidate, "hex");

  if (expectedBuf.length !== candidateBuf.length) {
    return false;
  }

  return crypto.timingSafeEqual(expectedBuf, candidateBuf);
}

/**
 * S5: PBKDF2 on the libuv thread pool, so hashing never blocks the event
 * loop. Same format and parameters as hashPassword.
 */
export async function hashPasswordAsync(password) {
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = (await pbkdf2Async(password, salt, PBKDF2_ITERATIONS, 32, "sha256")).toString("hex");
  return `pbkdf2$${PBKDF2_ITERATIONS}$${salt}$${hash}`;
}

// A valid hash of a random password. Checking against it costs as much as a
// real check, so an unknown e-mail takes as long as a wrong password (S12).
let dummyHashPromise = null;
function dummyHash() {
  if (!dummyHashPromise) {
    dummyHashPromise = hashPasswordAsync(crypto.randomBytes(16).toString("hex"));
  }
  return dummyHashPromise;
}

/** Async verifyPassword. A missing hash still costs one full PBKDF2 run. */
export async function verifyPasswordAsync(password, storedHash) {
  const hashToCheck = storedHash || (await dummyHash());
  const [scheme, iterationStr, salt, expectedHash] = hashToCheck.split("$");
  if (scheme !== "pbkdf2" || !iterationStr || !salt || !expectedHash) {
    return false;
  }
  const iterations = Number(iterationStr);
  if (!Number.isInteger(iterations) || iterations < 100000 || iterations > 10000000) {
    return false;
  }
  const candidateBuf = await pbkdf2Async(password, salt, iterations, 32, "sha256");
  const expectedBuf = Buffer.from(expectedHash, "hex");
  if (expectedBuf.length !== candidateBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(expectedBuf, candidateBuf) && Boolean(storedHash);
}

/**
 * Access token. S2: short-lived (15 min); callers put the session family id
 * in `sid` so lib/session can check the session is still active.
 */
export function signJwt(payload, ttlSeconds = ACCESS_TOKEN_TTL_SECONDS) {
  const now = Math.floor(Date.now() / 1000);
  const header = { alg: JWT_ALG, typ: "JWT" };
  const body = { ...payload, iat: now, exp: now + ttlSeconds };

  const encodedHeader = base64UrlEncode(JSON.stringify(header));
  const encodedBody = base64UrlEncode(JSON.stringify(body));
  const signingInput = `${encodedHeader}.${encodedBody}`;
  const signature = base64UrlEncode(signHmac(signingInput));

  return `${signingInput}.${signature}`;
}

export function verifyJwt(token) {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) {
      return null;
    }

    const [encodedHeader, encodedBody, encodedSignature] = parts;
    const headerJson = base64UrlDecode(encodedHeader).toString("utf8");
    const header = JSON.parse(headerJson);

    if (header.alg !== JWT_ALG || header.typ !== "JWT") {
      return null;
    }

    const signingInput = `${encodedHeader}.${encodedBody}`;
    const expectedSignature = signHmac(signingInput);
    const receivedSignature = base64UrlDecode(encodedSignature);

    if (expectedSignature.length !== receivedSignature.length) {
      return null;
    }

    if (!crypto.timingSafeEqual(expectedSignature, receivedSignature)) {
      return null;
    }

    const payloadJson = base64UrlDecode(encodedBody).toString("utf8");
    const payload = JSON.parse(payloadJson);
    const now = Math.floor(Date.now() / 1000);

    if (typeof payload.exp !== "number" || payload.exp < now) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

export const AUTH_COOKIE_NAME = "auth_token";
export const REFRESH_COOKIE_NAME = "refresh_token";
export const ACCESS_TOKEN_TTL_SECONDS = 15 * 60; // 15 minutes
export const REFRESH_TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60; // 7 days

export function signRefreshToken(payload, ttlSeconds = REFRESH_TOKEN_TTL_SECONDS) {
  const now = Math.floor(Date.now() / 1000);
  const jti = crypto.randomUUID();
  const header = { alg: JWT_ALG, typ: "Refresh" };
  const body = { ...payload, jti, iat: now, exp: now + ttlSeconds };

  const encodedHeader = base64UrlEncode(JSON.stringify(header));
  const encodedBody = base64UrlEncode(JSON.stringify(body));
  const signingInput = `${encodedHeader}.${encodedBody}`;
  const signature = base64UrlEncode(signHmac(signingInput));

  return { token: `${signingInput}.${signature}`, jti, exp: now + ttlSeconds };
}

export function verifyRefreshToken(token) {
  try {
    const parts = token.split(".");
    if (parts.length !== 3) {
      return null;
    }

    const [encodedHeader, encodedBody, encodedSignature] = parts;
    const headerJson = base64UrlDecode(encodedHeader).toString("utf8");
    const header = JSON.parse(headerJson);

    if (header.alg !== JWT_ALG || header.typ !== "Refresh") {
      return null;
    }

    const signingInput = `${encodedHeader}.${encodedBody}`;
    const expectedSignature = signHmac(signingInput);
    const receivedSignature = base64UrlDecode(encodedSignature);

    if (expectedSignature.length !== receivedSignature.length) {
      return null;
    }

    if (!crypto.timingSafeEqual(expectedSignature, receivedSignature)) {
      return null;
    }

    const payloadJson = base64UrlDecode(encodedBody).toString("utf8");
    const payload = JSON.parse(payloadJson);
    const now = Math.floor(Date.now() / 1000);

    if (typeof payload.exp !== "number" || payload.exp < now || !payload.jti) {
      return null;
    }

    return payload;
  } catch {
    return null;
  }
}

export function getAuthCookieOptions(maxAgeSeconds = ACCESS_TOKEN_TTL_SECONDS) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: maxAgeSeconds,
  };
}

export function getRefreshCookieOptions(maxAgeSeconds = REFRESH_TOKEN_TTL_SECONDS) {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/",
    maxAge: maxAgeSeconds,
  };
}


// ── Device cookies (S3) ─────────────────────────────────────
// After a successful login the browser gets a signed device cookie for that
// account (OWASP "device cookies"). Failed-login lockout then applies per
// device for known devices, and to unknown clients as one group, so an
// attacker cannot lock the owner out of a browser they have used before.

export const DEVICE_COOKIE_NAME = "pkb_device";
export const DEVICE_TOKEN_TTL_SECONDS = 180 * 24 * 60 * 60; // 180 days

function emailDigest(email) {
  return crypto
    .createHmac("sha256", requireJwtSecret())
    .update(`device:${String(email).trim().toLowerCase()}`)
    .digest("hex")
    .slice(0, 32);
}

export function signDeviceToken(email, ttlSeconds = DEVICE_TOKEN_TTL_SECONDS) {
  const now = Math.floor(Date.now() / 1000);
  const body = base64UrlEncode(
    JSON.stringify({ e: emailDigest(email), n: crypto.randomUUID(), exp: now + ttlSeconds })
  );
  const signingInput = `device.${body}`;
  return `${body}.${base64UrlEncode(signHmac(signingInput))}`;
}

/** The device id if the cookie is valid for this e-mail, else null. */
export function verifyDeviceToken(token, email) {
  try {
    const [body, signature] = String(token || "").split(".");
    if (!body || !signature) return null;
    const expected = signHmac(`device.${body}`);
    const received = base64UrlDecode(signature);
    if (expected.length !== received.length || !crypto.timingSafeEqual(expected, received)) {
      return null;
    }
    const payload = JSON.parse(base64UrlDecode(body).toString("utf8"));
    if (typeof payload.exp !== "number" || payload.exp < Math.floor(Date.now() / 1000)) return null;
    if (payload.e !== emailDigest(email) || typeof payload.n !== "string") return null;
    return payload.n;
  } catch {
    return null;
  }
}

export function getDeviceCookieOptions() {
  return {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "strict",
    path: "/api/auth",
    maxAge: DEVICE_TOKEN_TTL_SECONDS,
  };
}
