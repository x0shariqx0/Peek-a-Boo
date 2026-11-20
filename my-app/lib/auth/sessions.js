import { getCollection } from "@/lib/database/mongodb";

async function sessionsCollection() {
  return getCollection("sessions");
}

export async function createSessionRecord({
  jti,
  userId,
  ipAddress = "unknown",
  userAgent = "unknown",
  expiresAt,
}) {
  const collection = await sessionsCollection();
  const doc = {
    jti,
    userId,
    ipAddress,
    userAgent,
    revoked: false,
    createdAt: new Date().toISOString(),
    expiresAt: new Date(expiresAt * 1000).toISOString(),
  };

  await collection.insertOne(doc);
  return doc;
}

export async function getActiveSession(jti) {
  const collection = await sessionsCollection();
  const session = await collection.findOne({ jti, revoked: false });
  return session;
}

export async function revokeSession(jti) {
  const collection = await sessionsCollection();
  await collection.updateOne(
    { jti },
    { $set: { revoked: true, revokedAt: new Date().toISOString() } }
  );
}

export async function revokeAllUserSessions(userId) {
  const collection = await sessionsCollection();
  const result = await collection.updateMany(
    { userId, revoked: false },
    { $set: { revoked: true, revokedAt: new Date().toISOString() } }
  );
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

