import crypto from "crypto";
import { hashPassword } from "@/lib/auth/index";
import { getCollection } from "@/lib/database/mongodb";

const DEFAULT_ADMIN_ID = "00000000-0000-0000-0000-000000000001";
const DEFAULT_ADMIN_EMAIL =
  process.env.DEFAULT_ADMIN_EMAIL?.trim().toLowerCase() || "admin@peekaboo.local";
const DEFAULT_ADMIN_FULL_NAME =
  process.env.DEFAULT_ADMIN_FULL_NAME?.trim() || "System Administrator";
const DEFAULT_ADMIN_PASSWORD = process.env.DEFAULT_ADMIN_PASSWORD || "";

// S6: no built-in admin password. Without DEFAULT_ADMIN_PASSWORD no default
// admin is created (an existing one is kept).
function resolveDefaultAdminPassword() {
  return DEFAULT_ADMIN_PASSWORD;
}

function normalizeRole(role) {
  return role === "admin" ? "admin" : "user";
}

function toAppUser(user, credential) {
  if (!user) {
    return null;
  }

  return {
    id: user.id,
    fullName: user.fullName || "",
    email: user.email || "",
    passwordHash: credential?.passwordHash || "",
    role: normalizeRole(user.role),
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

function isDuplicateKeyError(error) {
  return error?.code === 11000;
}

async function usersCollection() {
  return getCollection("users");
}

async function credentialsCollection() {
  return getCollection("credentials");
}

// Every request now loads its user (S2), so the default-admin check runs
// once per process instead of once per lookup.
let defaultAdminEnsured = null;
function ensureDefaultAdminUser() {
  if (!defaultAdminEnsured) {
    defaultAdminEnsured = ensureDefaultAdminUserOnce().catch((error) => {
      defaultAdminEnsured = null;
      throw error;
    });
  }
  return defaultAdminEnsured;
}

async function ensureDefaultAdminUserOnce() {
  const adminPassword = resolveDefaultAdminPassword();
  if (!adminPassword) {
    return;
  }

  const users = await usersCollection();
  const credentials = await credentialsCollection();

  // The seeded admin is the record with DEFAULT_ADMIN_ID, whatever its e-mail
  // is now: it keeps (or regains) the admin role.
  const seededAdmin = await users.findOne({ id: DEFAULT_ADMIN_ID });
  if (seededAdmin) {
    if (seededAdmin.role !== "admin") {
      await users.updateOne(
        { id: DEFAULT_ADMIN_ID },
        { $set: { role: "admin", updatedAt: new Date().toISOString() } }
      );
    }
    return;
  }

  // Someone else holds the default admin e-mail. It is never promoted on the
  // strength of the address: once the admin moves to another e-mail, anyone
  // can register the old one, and would become admin on the next restart.
  const emailHolder = await users.findOne({ email: DEFAULT_ADMIN_EMAIL });
  if (emailHolder) {
    if (emailHolder.role !== "admin") {
      console.error(
        `[users] ${DEFAULT_ADMIN_EMAIL} belongs to a non-admin account; it was not promoted and no default admin was created.`
      );
    }
    return;
  }

  const nowIso = new Date().toISOString();
  const newAdminUser = {
    id: DEFAULT_ADMIN_ID,
    fullName: DEFAULT_ADMIN_FULL_NAME,
    email: DEFAULT_ADMIN_EMAIL,
    role: "admin",
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const newAdminCredential = {
    userId: DEFAULT_ADMIN_ID,
    passwordHash: hashPassword(adminPassword),
    createdAt: nowIso,
  };

  try {
    await users.insertOne(newAdminUser);
    await credentials.insertOne(newAdminCredential);
  } catch (error) {
    if (!isDuplicateKeyError(error)) {
      throw error;
    }
  }
}

export async function readUsers() {
  await ensureDefaultAdminUser();
  const users = await usersCollection();
  const credentials = await credentialsCollection();
  const userDocs = await users.find({}).sort({ createdAt: 1 }).toArray();
  
  const result = [];
  for (const user of userDocs) {
    const credential = await credentials.findOne({ userId: user.id });
    result.push(toAppUser(user, credential));
  }
  return result;
}

export async function findUserByEmail(email) {
  await ensureDefaultAdminUser();
  const users = await usersCollection();
  const credentials = await credentialsCollection();
  const normalizedEmail = email.trim().toLowerCase();
  const user = await users.findOne({ email: normalizedEmail });
  
  if (!user) {
    return null;
  }
  
  const credential = await credentials.findOne({ userId: user.id });
  return toAppUser(user, credential);
}

export async function findUserById(userId) {
  await ensureDefaultAdminUser();
  const users = await usersCollection();
  const credentials = await credentialsCollection();
  const user = await users.findOne({ id: userId });
  
  if (!user) {
    return null;
  }
  
  const credential = await credentials.findOne({ userId: user.id });
  return toAppUser(user, credential);
}

export async function createUser({ fullName, email, passwordHash }) {
  await ensureDefaultAdminUser();
  const users = await usersCollection();
  const credentials = await credentialsCollection();
  const normalizedEmail = email.trim().toLowerCase();
  const nowIso = new Date().toISOString();
  const userId = crypto.randomUUID();

  const newUser = {
    id: userId,
    fullName: fullName.trim(),
    email: normalizedEmail,
    role: "user",
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  const newCredential = {
    userId,
    passwordHash,
    createdAt: nowIso,
  };

  try {
    await users.insertOne(newUser);
    await credentials.insertOne(newCredential);
    return toAppUser(newUser, newCredential);
  } catch (error) {
    if (isDuplicateKeyError(error)) {
      return null;
    }
    throw error;
  }
}

export async function updateUserProfile(userId, { fullName, email }) {
  const users = await usersCollection();
  const credentials = await credentialsCollection();
  const normalizedEmail = email.trim().toLowerCase();
  const conflictingUser = await users.findOne({
    email: normalizedEmail,
    id: { $ne: userId },
  });

  if (conflictingUser) {
    return { user: null, error: "email_taken" };
  }

  const result = await users.findOneAndUpdate(
    { id: userId },
    {
      $set: {
        fullName: fullName.trim(),
        email: normalizedEmail,
        updatedAt: new Date().toISOString(),
      },
    },
    { returnDocument: "after" }
  );

  if (!result) {
    return { user: null, error: "not_found" };
  }

  const credential = await credentials.findOne({ userId });
  return { user: toAppUser(result, credential), error: null };
}

export async function updateUserPassword(userId, passwordHash) {
  const users = await usersCollection();
  const credentials = await credentialsCollection();
  
  // Update password in credentials collection
  await credentials.findOneAndUpdate(
    { userId },
    {
      $set: {
        passwordHash,
        updatedAt: new Date().toISOString(),
      },
    },
    { returnDocument: "after" }
  );

  // Get updated user
  const user = await users.findOne({ id: userId });
  const credential = await credentials.findOne({ userId });
  
  return toAppUser(user, credential);
}
