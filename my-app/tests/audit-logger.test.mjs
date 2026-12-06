import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  extractClientInfo,
  logAuditEvent,
} from "../lib/security/audit-logger.js";

// Ensure NODE_ENV is set to test so MongoDB is bypassed
process.env.NODE_ENV = "test";

describe("Security Audit Logger", () => {
  it("should use X-Forwarded-For only behind trusted proxies (S11)", () => {
    const headerMap = new Map([
      ["x-forwarded-for", "192.168.1.100, 10.0.0.1"],
      ["user-agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"],
    ]);
    const mockRequest = {
      headers: {
        get: (name) => headerMap.get(name.toLowerCase()),
      },
    };

    delete process.env.TRUSTED_PROXY_COUNT;
    const untrusted = extractClientInfo(mockRequest);
    assert.equal(untrusted.ipAddress, "direct", "Unverified XFF is not an address");
    assert.equal(untrusted.forwardedFor, "192.168.1.100, 10.0.0.1", "Raw XFF is kept apart");
    assert.ok(untrusted.userAgent.includes("Windows NT"), "Must extract user agent");

    process.env.TRUSTED_PROXY_COUNT = "1";
    const trusted = extractClientInfo(mockRequest);
    delete process.env.TRUSTED_PROXY_COUNT;
    assert.equal(trusted.ipAddress, "10.0.0.1", "The hop our one trusted proxy appended");
    assert.equal(trusted.forwardedFor, undefined);
  });

  it("should fallback gracefully when IP and User-Agent headers are absent", () => {
    const emptyRequest = {
      headers: {
        get: () => null,
      },
    };

    const { ipAddress, userAgent } = extractClientInfo(emptyRequest);
    assert.equal(ipAddress, "direct");
    assert.equal(userAgent, "unknown");
  });

  it("should create a structured audit log entry with UUID and timestamp", async () => {
    const entry = await logAuditEvent({
      action: "AUTH_LOGIN_SUCCESS",
      userId: "test-user-id",
      ipAddress: "10.10.10.10",
      userAgent: "SecurityScanner/1.0",
      status: "SUCCESS",
      details: { role: "admin", method: "password" },
    });

    assert.ok(entry.id, "Audit log must contain a generated UUID");
    assert.ok(entry.timestamp, "Audit log must contain an ISO timestamp");
    assert.equal(entry.action, "AUTH_LOGIN_SUCCESS");
    assert.equal(entry.userId, "test-user-id");
    assert.equal(entry.status, "SUCCESS");
    assert.equal(entry.details.role, "admin");
  });
});
