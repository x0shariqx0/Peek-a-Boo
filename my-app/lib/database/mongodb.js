import { MongoClient, GridFSBucket } from "mongodb";

const DEFAULT_DB_NAME = "peekaboo";

// S6: no built-in credentials in any environment.
function resolveMongoUri() {
  const configuredUri = process.env.MONGODB_URI?.trim();
  if (!configuredUri) {
    throw new Error("MONGODB_URI must be configured.");
  }
  return configuredUri;
}

function resolveDbName() {
  return process.env.MONGODB_DB_NAME?.trim() || DEFAULT_DB_NAME;
}

const globalForMongo = globalThis;
const mongoCache =
  globalForMongo.__peekabooMongoCache ||
  (globalForMongo.__peekabooMongoCache = {
    client: null,
    db: null,
    bucket: null,
    connectPromise: null,
    indexPromise: null,
  });

async function getMongoClient() {
  if (mongoCache.client) {
    return mongoCache.client;
  }

  if (!mongoCache.connectPromise) {
    const client = new MongoClient(resolveMongoUri(), {
      appName: "peekaboo-web",
    });
    mongoCache.connectPromise = client.connect();
  }

  mongoCache.client = await mongoCache.connectPromise;
  return mongoCache.client;
}

async function ensureIndexes(db) {
  if (!mongoCache.indexPromise) {
    mongoCache.indexPromise = Promise.all([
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
      db.collection("artifacts").createIndex(
        { sha256: 1 },
        { unique: true, name: "uniq_sha256" }
      ),
      db.collection("reports").createIndex(
        { artifactId: 1, version: 1 },
        { unique: true, name: "uniq_report_version" }
      ),
      db.collection("sessions").createIndex(
        { jti: 1 },
        { unique: true, name: "uniq_session_jti" }
      ),
      db.collection("sessions").createIndex(
        { userId: 1, revoked: 1 },
        { name: "sessions_by_user" }
      ),
      db.collection("sessions").createIndex(
        { familyId: 1, revoked: 1 },
        { name: "sessions_by_family" }
      ),
      db.collection("jobs").createIndex(
        { "lift.state": 1, userId: 1 },
        { name: "jobs_by_lift_state" }
      ),
      db.collection("lift_ir_index").createIndex(
        { jobId: 1 },
        { unique: true, name: "uniq_lift_ir_job" }
      ),
      db.collection("audit_logs").createIndex(
        { timestamp: -1 },
        { name: "audit_logs_timestamp" }
      ),
      db.collection("audit_logs").createIndex(
        { userId: 1, timestamp: -1 },
        { name: "audit_logs_by_user" }
      ),
    ]);
  }

  await mongoCache.indexPromise;
}

export async function getDb() {
  if (mongoCache.db) {
    return mongoCache.db;
  }

  const client = await getMongoClient();
  const db = client.db(resolveDbName());
  await ensureIndexes(db);
  mongoCache.db = db;
  return mongoCache.db;
}

export async function getCollection(name) {
  const db = await getDb();
  return db.collection(name);
}

export async function getGridFSBucket() {
  if (mongoCache.bucket) {
    return mongoCache.bucket;
  }

  const db = await getDb();
  mongoCache.bucket = new GridFSBucket(db, { bucketName: 'uploads' });
  return mongoCache.bucket;
}
