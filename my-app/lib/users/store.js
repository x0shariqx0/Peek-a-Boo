import { promises as fs } from "fs";
import path from "path";
import crypto from "crypto";
import { hashPassword } from "@/lib/auth/index";

const dataDir = path.join(process.cwd(), "data");
const usersFile = path.join(dataDir, "users.json");

const DEFAULT_ADMIN_ID = "00000000-0000-0000-0000-000000000001";
const DEFAULT_ADMIN_EMAIL =
  process.env.DEFAULT_ADMIN_EMAIL?.trim().toLowerCase() || "admin@peekaboo.local";
const DEFAULT_ADMIN_FULL_NAME =
  process.env.DEFAULT_ADMIN_FULL_NAME?.trim() || "System Administrator";
const DEFAULT_ADMIN_PASSWORD = process.env.DEFAULT_ADMIN_PASSWORD || "";

async function ensureUsersFile() {
  await fs.mkdir(dataDir, { recursive: true });
  try {
    await fs.access(usersFile);
  } catch {
    await fs.writeFile(usersFile, "[]", "utf8");
  }
}

function normalizeUsers(users) {
  let didChange = false;
  const normalized = users.map((user) => {
    if (!user || typeof user !== "object") {
      didChange = true;
      return null;
    }

    if (user.role !== "admin" && user.role !== "user") {
      didChange = true;
      return { ...user, role: "user" };
    }

    return user;
  });

  return { users: normalized.filter(Boolean), didChange };
}

function resolveDefaultAdminPassword() {
  if (DEFAULT_ADMIN_PASSWORD) {
    return DEFAULT_ADMIN_PASSWORD;
  }

  if (process.env.NODE_ENV === "production") {
    return "";
  }

  return "Admin@123456";
}

async function ensureDefaultAdminUser(users) {
  const adminPassword = resolveDefaultAdminPassword();
  if (!adminPassword) {
    return { users, didChange: false };
  }

  const existingAdmin = users.find((u) => u?.email === DEFAULT_ADMIN_EMAIL);
  if (existingAdmin) {
    if (existingAdmin.role !== "admin") {
      const updatedUsers = users.map((u) =>
        u.email === DEFAULT_ADMIN_EMAIL ? { ...u, role: "admin" } : u
      );
      return { users: updatedUsers, didChange: true };
    }
    return { users, didChange: false };
  }

  const newAdmin = {
    id: DEFAULT_ADMIN_ID,
    fullName: DEFAULT_ADMIN_FULL_NAME,
    email: DEFAULT_ADMIN_EMAIL,
    passwordHash: hashPassword(adminPassword),
    role: "admin",
    createdAt: new Date().toISOString(),
  };

  return { users: [...users, newAdmin], didChange: true };
}

export async function readUsers() {
  await ensureUsersFile();
  const raw = await fs.readFile(usersFile, "utf8");

  try {
    const parsed = JSON.parse(raw);
    const list = Array.isArray(parsed) ? parsed : [];
    const normalized = normalizeUsers(list);
    const withAdmin = await ensureDefaultAdminUser(normalized.users);

    if (normalized.didChange || withAdmin.didChange) {
      await writeUsers(withAdmin.users);
    }

    return withAdmin.users;
  } catch {
    return [];
  }
}

async function writeUsers(users) {
  await fs.writeFile(usersFile, JSON.stringify(users, null, 2), "utf8");
}

export async function findUserByEmail(email) {
  const users = await readUsers();
  const normalizedEmail = email.trim().toLowerCase();
  return users.find((u) => u.email === normalizedEmail) || null;
}

export async function findUserById(userId) {
  const users = await readUsers();
  return users.find((u) => u.id === userId) || null;
}

export async function createUser({ fullName, email, passwordHash }) {
  const users = await readUsers();
  const normalizedEmail = email.trim().toLowerCase();

  const existingUser = users.find((u) => u.email === normalizedEmail);
  if (existingUser) {
    return null;
  }

  const newUser = {
    id: crypto.randomUUID(),
    fullName: fullName.trim(),
    email: normalizedEmail,
    passwordHash,
    role: "user",
    createdAt: new Date().toISOString(),
  };

  users.push(newUser);
  await writeUsers(users);
  return newUser;
}

export async function updateUserProfile(userId, { fullName, email }) {
  const users = await readUsers();
  const userIndex = users.findIndex((u) => u.id === userId);

  if (userIndex === -1) {
    return { user: null, error: "not_found" };
  }

  const normalizedEmail = email.trim().toLowerCase();
  const conflictingUser = users.find(
    (u) => u.email === normalizedEmail && u.id !== userId
  );

  if (conflictingUser) {
    return { user: null, error: "email_taken" };
  }

  const updatedUser = {
    ...users[userIndex],
    fullName: fullName.trim(),
    email: normalizedEmail,
  };

  users[userIndex] = updatedUser;
  await writeUsers(users);
  return { user: updatedUser, error: null };
}

export async function updateUserPassword(userId, passwordHash) {
  const users = await readUsers();
  const userIndex = users.findIndex((u) => u.id === userId);

  if (userIndex === -1) {
    return null;
  }

  const updatedUser = {
    ...users[userIndex],
    passwordHash,
  };

  users[userIndex] = updatedUser;
  await writeUsers(users);
  return updatedUser;
}

