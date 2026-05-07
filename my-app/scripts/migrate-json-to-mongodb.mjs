import { promises as fs } from "node:fs";
import path from "node:path";
import { MongoClient } from "mongodb";

const DEFAULT_DB_NAME = "peekaboo";
const DEFAULT_DEV_URI =
  "mongodb://admin:change_me_strong_password@localhost:27017/peekaboo?authSource=admin";

const appRoot = process.cwd();
const mongoUri = process.env.MONGODB_URI?.trim() || DEFAULT_DEV_URI;
const dbName = process.env.MONGODB_DB_NAME?.trim() || DEFAULT_DB_NAME;

async function readJsonArray(filename) {
  const filePath = path.join(appRoot, "data", filename);

  try {
    const raw = await fs.readFile(filePath, "utf8");
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    if (error.code === "ENOENT") {
      return [];
    }
    throw error;
  }
}

async function ensureIndexes(db) {
  await Promise.all([
    db.collection("users").createIndex(
      { id: 1 },
      { unique: true, name: "uniq_user_id" }
    ),
    db.collection("users").createIndex(
      { email: 1 },
      { unique: true, name: "uniq_user_email" }
    ),
    db.collection("jobs").createIndex(
      { id: 1 },
      { unique: true, name: "uniq_job_id" }
    ),
    db.collection("jobs").createIndex(
      { userId: 1, createdAt: -1 },
      { name: "jobs_by_user_created" }
    ),
    db.collection("jobs").createIndex(
      { status: 1, updatedAt: -1 },
      { name: "jobs_by_status_updated" }
    ),
  ]);
}

function normalizeUser(user) {
  if (!user?.id || !user?.email) {
    return null;
  }

  return {
    ...user,
    email: user.email.trim().toLowerCase(),
    role: user.role === "admin" ? "admin" : "user",
    updatedAt: user.updatedAt || user.createdAt || new Date().toISOString(),
  };
}

function normalizeJob(job) {
  if (!job?.id || !job?.userId) {
    return null;
  }

  return {
    ...job,
    status: job.status || "queued",
    outputPath: job.outputPath || null,
    outputFilename: job.outputFilename || null,
    error: job.error || null,
    updatedAt: job.updatedAt || job.createdAt || new Date().toISOString(),
  };
}

async function upsertById(collection, docs) {
  const operations = docs
    .filter(Boolean)
    .map((doc) => ({
      updateOne: {
        filter: { id: doc.id },
        update: { $set: doc },
        upsert: true,
      },
    }));

  if (operations.length === 0) {
    return { matchedCount: 0, upsertedCount: 0, modifiedCount: 0 };
  }

  return collection.bulkWrite(operations, { ordered: false });
}

async function main() {
  const client = new MongoClient(mongoUri, { appName: "peekaboo-json-migration" });

  try {
    await client.connect();
    const db = client.db(dbName);
    await ensureIndexes(db);

    const users = (await readJsonArray("users.json")).map(normalizeUser);
    const jobs = (await readJsonArray("jobs.json")).map(normalizeJob);

    const userResult = await upsertById(db.collection("users"), users);
    const jobResult = await upsertById(db.collection("jobs"), jobs);

    console.log(
      `Users migrated: ${userResult.upsertedCount} inserted, ${userResult.modifiedCount} updated.`
    );
    console.log(
      `Jobs migrated: ${jobResult.upsertedCount} inserted, ${jobResult.modifiedCount} updated.`
    );
  } finally {
    await client.close();
  }
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
