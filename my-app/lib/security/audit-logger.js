import crypto from "crypto";
import { getCollection } from "../database/mongodb.js";
import { clientIp } from "./rate-limit.js";

async function auditCollection() {
  return getCollection("audit_logs");
}

/**
 * Client details for audit entries (S11). The address comes from clientIp(),
 * which trusts X-Forwarded-For only behind TRUSTED_PROXY_COUNT proxies;
 * otherwise it is "direct". A client-supplied X-Forwarded-For is kept apart
 * as `forwardedFor`, so it is never mistaken for a verified address.
 */
export function extractClientInfo(request) {
  const ipAddress = request.headers?.get ? clientIp(request) : "unknown";
  const userAgent = (request.headers?.get?.("user-agent") || "unknown").slice(0, 300);
  const rawForwarded = request.headers?.get?.("x-forwarded-for");
  const forwardedFor = ipAddress === "direct" && rawForwarded ? rawForwarded.slice(0, 200) : undefined;
  return { ipAddress, userAgent, ...(forwardedFor ? { forwardedFor } : {}) };
}

/**
 * Records a structured security audit log entry.
 *
 * @param {Object} entry
 * @param {string} entry.action - e.g. "AUTH_LOGIN_SUCCESS", "AUTH_LOGIN_FAILED", "PASSWORD_CHANGE", "SESSIONS_REVOKE"
 * @param {string|null} [entry.userId] - User ID if known
 * @param {string} [entry.ipAddress] - Client IP address
 * @param {string} [entry.userAgent] - Client User-Agent string
 * @param {"SUCCESS"|"FAILURE"|"WARNING"} [entry.status="SUCCESS"]
 * @param {Object} [entry.details={}] - Additional metadata or context
 */
export async function logAuditEvent({
  action,
  userId = null,
  ipAddress = "unknown",
  userAgent = "unknown",
  forwardedFor = undefined,
  status = "SUCCESS",
  details = {},
}) {
  const doc = {
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    action,
    userId,
    ipAddress,
    ...(forwardedFor ? { forwardedFor } : {}),
    userAgent,
    status,
    details,
  };

  // Only attempt database persistence if not in unit testing mode without DB
  if (process.env.NODE_ENV !== "test") {
    try {
      const col = await auditCollection();
      await col.insertOne(doc);
    } catch (err) {
      console.warn(`[AUDIT_LOG_ERROR] Could not write audit log: ${err?.message}`);
    }
  }

  // Emit structured JSON log to stdout for container log collectors
  console.log(JSON.stringify({ audit: true, ...doc }));

  return doc;
}

/**
 * Fetches recent audit logs for a user or system-wide (admin).
 */
export async function listAuditLogs({ userId = null, limit = 50 } = {}) {
  try {
    const col = await auditCollection();
    const query = userId ? { userId } : {};
    const logs = await col
      .find(query)
      .sort({ timestamp: -1 })
      .limit(limit)
      .toArray();

    return logs.map((log) => ({
      id: log.id,
      timestamp: log.timestamp,
      action: log.action,
      userId: log.userId,
      ipAddress: log.ipAddress,
      userAgent: log.userAgent,
      status: log.status,
      details: log.details || {},
    }));
  } catch {
    return [];
  }
}

/**
 * A short, stable fingerprint of an e-mail for failure entries (S11), so
 * mistyped addresses (sometimes passwords) are not stored in clear text.
 */
export function emailFingerprint(email) {
  return crypto
    .createHash("sha256")
    .update(String(email || "").trim().toLowerCase())
    .digest("hex")
    .slice(0, 16);
}
