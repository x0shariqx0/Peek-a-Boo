// Runs once on first database initialization.

db = db.getSiblingDB("peekaboo");

// Create collections
db.createCollection("users");
db.createCollection("credentials");
db.createCollection("jobs");
db.createCollection("artifacts");
db.createCollection("reports");

// Users collection: Profile information only
db.users.createIndex({ id: 1 }, { unique: true, name: "uniq_user_id" });
db.users.createIndex({ email: 1 }, { unique: true, name: "uniq_user_email" });

// Credentials collection: Authentication data only
db.credentials.createIndex({ userId: 1 }, { unique: true, name: "uniq_credential_user" });

// Jobs queries by user and status
db.jobs.createIndex({ id: 1 }, { unique: true, name: "uniq_job_id" });
db.jobs.createIndex({ userId: 1, createdAt: -1 }, { name: "jobs_by_user_created" });
db.jobs.createIndex({ artifactId: 1 }, { name: "jobs_by_artifact" });
db.jobs.createIndex({ status: 1, updatedAt: -1 }, { name: "jobs_by_status_updated" });

// Artifacts: one document per binary hash
db.artifacts.createIndex({ sha256: 1 }, { unique: true, name: "uniq_sha256" });

// Reports: one versioned report per artifact
db.reports.createIndex({ artifactId: 1, version: 1 }, { unique: true, name: "uniq_report_version" });

print("Mongo init complete: collections and indexes created.");
