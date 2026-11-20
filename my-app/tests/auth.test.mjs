import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  hashPassword,
  verifyPassword,
  signJwt,
  verifyJwt,
  signRefreshToken,
  verifyRefreshToken,
} from "../lib/auth/index.js";

describe("Auth Library - Password Hashing", () => {
  it("should hash a password and verify correctly", () => {
    const rawPassword = "SuperSecretPassword123!";
    const hash = hashPassword(rawPassword);

    assert.ok(hash.startsWith("pbkdf2$"), "Hash should start with pbkdf2$");
    assert.equal(
      verifyPassword(rawPassword, hash),
      true,
      "Valid password should verify"
    );
  });

  it("should reject an incorrect password", () => {
    const rawPassword = "SuperSecretPassword123!";
    const hash = hashPassword(rawPassword);

    assert.equal(
      verifyPassword("WrongPassword123!", hash),
      false,
      "Incorrect password must return false"
    );
  });

  it("should reject malformed hashes gracefully", () => {
    assert.equal(verifyPassword("password", ""), false);
    assert.equal(verifyPassword("password", "invalid$format"), false);
    assert.equal(verifyPassword("password", "sha1$100$salt$hash"), false);
  });
});

describe("Auth Library - JWT Signing & Verification", () => {
  it("should sign and verify a valid JWT payload", () => {
    const payload = {
      sub: "user-12345",
      email: "analyst@peekaboo.local",
      role: "admin",
    };

    const token = signJwt(payload, 3600);
    assert.ok(typeof token === "string", "Token must be a string");
    assert.equal(token.split(".").length, 3, "JWT must have 3 dot-separated parts");

    const decoded = verifyJwt(token);
    assert.ok(decoded !== null, "Token verification should succeed");
    assert.equal(decoded.sub, payload.sub);
    assert.equal(decoded.email, payload.email);
    assert.equal(decoded.role, payload.role);
    assert.ok(decoded.exp > decoded.iat, "exp must be after iat");
  });

  it("should reject tampered or corrupted JWTs", () => {
    const token = signJwt({ sub: "user-1" }, 3600);
    const tampered = token.slice(0, -5) + "abcde";

    assert.equal(verifyJwt(tampered), null, "Tampered signature should fail");
    assert.equal(verifyJwt("not.a.valid.jwt"), null, "Malformed token should fail");
    assert.equal(verifyJwt(""), null, "Empty token should fail");
  });

  it("should reject expired tokens", () => {
    const token = signJwt({ sub: "user-expired" }, -10);
    const decoded = verifyJwt(token);
    assert.equal(decoded, null, "Expired token must return null");
  });
});

describe("Auth Library - Refresh Tokens & Token Rotation", () => {
  it("should sign and verify a valid refresh token", () => {
    const payload = { sub: "user-456", role: "user" };
    const { token, jti, exp } = signRefreshToken(payload, 604800);

    assert.ok(token, "Refresh token string should be returned");
    assert.ok(jti, "Unique jti should be generated");
    assert.ok(exp > Date.now() / 1000, "Expiration must be in the future");

    const decoded = verifyRefreshToken(token);
    assert.ok(decoded !== null, "Refresh token should verify successfully");
    assert.equal(decoded.sub, payload.sub);
    assert.equal(decoded.jti, jti);
  });

  it("should reject a regular access token when passed to verifyRefreshToken", () => {
    const accessToken = signJwt({ sub: "user-123" }, 3600);
    const decoded = verifyRefreshToken(accessToken);
    assert.equal(decoded, null, "Access token with typ: JWT must be rejected by verifyRefreshToken");
  });

  it("should reject an expired refresh token", () => {
    const { token } = signRefreshToken({ sub: "user-old" }, -100);
    const decoded = verifyRefreshToken(token);
    assert.equal(decoded, null, "Expired refresh token must return null");
  });

  it("should reject a tampered refresh token", () => {
    const { token } = signRefreshToken({ sub: "user-tamper" }, 3600);
    const tampered = token.slice(0, -6) + "123456";
    const decoded = verifyRefreshToken(tampered);
    assert.equal(decoded, null, "Tampered refresh token signature must return null");
  });
});
