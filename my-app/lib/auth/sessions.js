import { getCollection } from "@/lib/database/mongodb";

// A login starts a session family. Each refresh rotates the refresh token:
// the old record is marked `rotated` and a new record joins the same family.
// Access tokens carry the family id (`sid`), so ending the family (logout,
// revoke-all, password change, refresh-token reuse) ends access at once (S2).

/** How long a just-rotated refresh token may be replayed without alarm. */
export const ROTATION_GRACE_MS = 30 * 1000;

async function sessionsCollection() {
  return getCollection("sessions");
}

function nowIso() {
  return new Date().toISOString();
}

/** Records created before session families have no familyId: use the jti. */
export function familyOf(session) {
  return session?.familyId || session?.jti || null;
}

function familyFilter(familyId) {
  return {
    $or: [{ familyId }, { jti: familyId, familyId: { $exists: false } }],
  };
}

export async function createSessionRecord({
  jti,
  familyId = jti,
  userId,
  ipAddress = "unknown",
  userAgent = "unknown",
  expiresAt,
}) {
  const collection = await sessionsCollection();
  const doc = {
    jti,
    familyId,
    userId,
    ipAddress,
    userAgent,
    revoked: false,
    createdAt: nowIso(),
    expiresAt: new Date(expiresAt * 1000).toISOString(),
  };

  await collection.insertOne(doc);
  return doc;
}

export async function getActiveSession(jti) {
  const collection = await sessionsCollection();
  return collection.findOne({ jti, revoked: false, expiresAt: { $gt: nowIso() } });
}

/** Any session record, active or not. */
export async function findSession(jti) {
  const collection = await sessionsCollection();
  return collection.findOne({ jti });
}

/** True while the family has an unrevoked, unexpired refresh session. */
export async function isFamilyActive(familyId, userId) {
  if (!familyId) return false;
  const collection = await sessionsCollection();
  const session = await collection.findOne({
    ...familyFilter(familyId),
    revoked: false,
    expiresAt: { $gt: nowIso() },
  });
  return Boolean(session && (!userId || session.userId === userId));
}

/**
 * Atomically claim a refresh token for rotation. Returns the session record
 * if this call won, or null if the token was already used or revoked.
 */
export async function claimSessionForRotation(jti) {
  const collection = await sessionsCollection();
  return collection.findOneAndUpdate(
    { jti, revoked: false, expiresAt: { $gt: nowIso() } },
    {
      $set: {
        revoked: true,
        revokedReason: "rotated",
        revokedAt: nowIso(),
        rotatedAt: nowIso(),
      },
    },
    { returnDocument: "before" }
  );
}

export async function revokeSession(jti) {
  const collection = await sessionsCollection();
  await collection.updateOne(
    { jti },
    { $set: { revoked: true, revokedReason: "logout", revokedAt: nowIso() } }
  );
}

/** End every session in a family (logout, refresh-token reuse). */
export async function revokeFamily(familyId, reason = "logout") {
  if (!familyId) return 0;
  const collection = await sessionsCollection();
  const result = await collection.updateMany(
    { ...familyFilter(familyId), revoked: false },
    { $set: { revoked: true, revokedReason: reason, revokedAt: nowIso() } }
  );
  return result.modifiedCount;
}

export async function revokeAllUserSessions(userId, { exceptFamilyId = null, reason = "revoke_all" } = {}) {
  const collection = await sessionsCollection();
  const filter = { userId, revoked: false };
  if (exceptFamilyId) {
    filter.$nor = [familyFilter(exceptFamilyId)];
  }
  const result = await collection.updateMany(filter, {
    $set: { revoked: true, revokedReason: reason, revokedAt: nowIso() },
  });
  return result.modifiedCount;
}

export async function listUserSessions(userId) {
  const collection = await sessionsCollection();
  const sessions = await collection
    .find({ userId, revoked: false })
    .sort({ createdAt: -1 })
    .toArray();
  return sessions;
}
