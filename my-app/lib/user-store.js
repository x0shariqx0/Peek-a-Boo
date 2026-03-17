import { promises as fs } from "fs";
import path from "path";
import crypto from "crypto";

const dataDir = path.join(process.cwd(), "data");
const usersFile = path.join(dataDir, "users.json");

async function ensureUsersFile() {
  await fs.mkdir(dataDir, { recursive: true });
  try {
    await fs.access(usersFile);
  } catch {
    await fs.writeFile(usersFile, "[]", "utf8");
  }
}

export async function readUsers() {
  await ensureUsersFile();
  const raw = await fs.readFile(usersFile, "utf8");

  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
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
