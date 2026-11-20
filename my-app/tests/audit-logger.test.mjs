import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  extractClientInfo,
  logAuditEvent,
} from "../lib/security/audit-logger.js";

// Ensure NODE_ENV is set to test so MongoDB is bypassed
process.env.NODE_ENV = "test";

describe("Security Audit Logger", () => {
  it("should extract client IP and user-agent from headers", () => {
    const headerMap = new Map([
      ["x-forwarded-for", "192.168.1.100, 10.0.0.1"],
      ["user-agent", "Mozilla/5.0 (Windows NT 10.0; Win64; x64)"],
    ]);
    const mockRequest = {
      headers: {
        get: (name) => headerMap.get(name.toLowerCase()),
      },
    };

    const { ipAddress, userAgent } = extractClientInfo(mockRequest);
    assert.equal(ipAddress, "192.168.1.100", "Must extract primary client IP");
    assert.ok(userAgent.includes("Windows NT"), "Must extract user agent");
  });

  it("should fallback gracefully when IP and User-Agent headers are absent", () => {
    const emptyRequest = {
      headers: {
        get: () => null,
      },
    };

    const { ipAddress, userAgent } = extractClientInfo(emptyRequest);
    assert.equal(ipAddress, "127.0.0.1");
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
