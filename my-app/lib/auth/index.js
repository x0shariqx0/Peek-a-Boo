import crypto from "crypto";

const JWT_ALG = "HS256";
const JWT_SECRET =
  process.env.JWT_SECRET?.trim() ||
  (process.env.NODE_ENV === "production" ? "" : "dev-only-change-this-secret");
const TOKEN_TTL_SECONDS = 60 * 60 * 24 * 7; // 7 days

function requireJwtSecret() {
  if (!JWT_SECRET) {
    throw new Error(
      "JWT_SECRET must be configured in production. Set it in environment variables."
    );
  }

  return JWT_SECRET;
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
  const iterations = 210000;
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

export function signJwt(payload, ttlSeconds = TOKEN_TTL_SECONDS) {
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

export function getAuthCookieOptions(maxAgeSeconds = TOKEN_TTL_SECONDS) {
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

