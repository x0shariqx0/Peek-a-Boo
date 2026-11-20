import crypto from "crypto";
import { getCollection } from "../database/mongodb.js";

async function auditCollection() {
  return getCollection("audit_logs");
}

export function extractClientInfo(request) {
  const forwarded = request.headers?.get?.("x-forwarded-for");
  const ipAddress = forwarded ? forwarded.split(",")[0].trim() : "127.0.0.1";
  const userAgent = request.headers?.get?.("user-agent") || "unknown";
  return { ipAddress, userAgent };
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
  status = "SUCCESS",
  details = {},
}) {
  const doc = {
    id: crypto.randomUUID(),
    timestamp: new Date().toISOString(),
    action,
    userId,
    ipAddress,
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
