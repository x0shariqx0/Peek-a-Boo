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
