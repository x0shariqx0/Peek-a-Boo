# MongoDB Database Documentation

Complete guide to understanding and managing the MongoDB database for PEEK-A-BOO, including GridFS for file storage.

## Table of Contents

1. [MongoDB Overview](#mongodb-overview)
2. [Database Architecture](#database-architecture)
3. [Collections](#collections)
4. [GridFS for File Storage](#gridfs-for-file-storage)
5. [Indexes](#indexes)
6. [Connection & Authentication](#connection--authentication)
7. [Data Persistence](#data-persistence)
8. [Common Operations](#common-operations)
9. [Monitoring & Maintenance](#monitoring--maintenance)
10. [Troubleshooting](#troubleshooting)

## MongoDB Overview

MongoDB is a NoSQL document database used for storing:

- **User documents**: Profile information only
- **Credential documents**: Password hashes and auth data
- **Job documents**: Analysis job metadata
- **File metadata**: File information stored in GridFS
- **File chunks**: Actual file binary data in GridFS

### Why MongoDB for This Project?

```
Benefits:
✓ Flexible schema (can evolve over time)
✓ GridFS built-in for file storage (no separate file system needed)
✓ Automatic ObjectId generation
✓ Rich query language
✓ Indexes for fast queries
✓ Easy to deploy in Docker

Drawbacks:
✗ Higher memory usage than relational DB
✗ Denormalization needed for performance
✗ No ACID transactions across collections (within collection is OK)
```

## Database Architecture

### Connection Architecture

```
Application Layer
       ↓
MongoDB Driver (Node.js)
       ↓
TCP Connection (Port 27017)
       ↓
MongoDB Server (Docker Container)
       ↓
Persistent Storage (Docker Volume or ephemeral)
```

### Current Deployment

```
Docker Container: peekaboo-mongodb
├─ Image: mongo:7 (official MongoDB)
├─ Port: 27017 (default MongoDB port)
├─ Auth: Username: admin, Password: strongpassword123
├─ Database: peekaboo
└─ Storage: Ephemeral (lost on container restart)
```

### Multi-Collection Architecture

```
peekaboo database
├─ users collection
│  └─ Documents: User profile information only
├─ credentials collection
│  └─ Documents: Password hashes and auth metadata
├─ jobs collection
│  └─ Documents: Analysis job metadata
├─ artifacts collection
│  └─ Documents: Binary artifact metadata (future)
├─ fs.files collection (GridFS)
│  └─ File metadata for uploaded/generated files
└─ fs.chunks collection (GridFS)
   └─ Actual file binary data in 256KB chunks
```

## Collections

### Users Collection

```javascript
db.users.find()

[
  {
    _id: ObjectId("507f1f77bcf86cd799439011"),
    id: "550e8400-e29b-41d4-a716-446655440000",
    email: "admin@peekaboo.local",
    fullName: "System Administrator",
    role: "admin",
    createdAt: "2024-05-07T10:30:00Z"
  },
  {
    _id: ObjectId("507f1f77bcf86cd799439012"),
    id: "550e8400-e29b-41d4-a716-446655440001",
    email: "user@example.com",
    fullName: "John Doe",
    role: "user",
    createdAt: "2024-05-07T11:00:00Z"
  }
]
```

**Indexes:**
```javascript
// Unique on application ID
db.users.createIndex({ id: 1 }, { unique: true, name: "uniq_user_id" })

// Unique on email (for login lookups)
db.users.createIndex({ email: 1 }, { unique: true, name: "uniq_user_email" })
```

### Credentials Collection

```javascript
db.credentials.find()

[
  {
    _id: ObjectId("507f1f77bcf86cd799439021"),
    userId: "550e8400-e29b-41d4-a716-446655440000",
    passwordHash: "pbkdf2$210000$abc123def456$hash...",
    createdAt: "2024-05-07T10:30:00Z",
    updatedAt: "2024-05-07T10:30:00Z"
  }
]
```

**Indexes:**
```javascript
// Unique on userId
db.credentials.createIndex({ userId: 1 }, { unique: true, name: "uniq_credential_user" })
```

**Operations:**
```javascript
// Find user by email (login)
db.users.findOne({ email: "user@example.com" })

// Find user by UUID (session)
db.users.findOne({ id: "550e8400-e29b-41d4-a716-446655440000" })

// Create new user
db.users.insertOne({
  id: uuid(),
  email: "newuser@example.com",
  fullName: "New User",
  passwordHash: hashPassword("password"),
  role: "user",
  createdAt: new Date().toISOString()
})

// Update user profile
db.users.updateOne(
  { id: "550e8400-e29b-41d4-a716-446655440000" },
  { $set: { fullName: "Updated Name" } }
)
```

### Jobs Collection

```javascript
db.jobs.find()

[
  {
    _id: ObjectId("507f191e810c19729de860eb"),
    id: "f47ac10b-58cc-4372-a567-0e02b2c3d479",
    userId: "550e8400-e29b-41d4-a716-446655440000",
    originalFilename: "malware.exe",
    fileSizeBytes: 5242880,
    inputFileId: ObjectId("507f191e810c19729de860ec"),  // GridFS file ID
    outputFileId: ObjectId("507f191e810c19729de860ed"),  // GridFS file ID
    outputFilename: "malware-deobfuscated.exe",
    status: "completed",
    error: null,
    createdAt: "2024-05-07T10:30:00Z",
    updatedAt: "2024-05-07T10:30:12Z"
  },
  {
    _id: ObjectId("507f191e810c19729de860ee"),
    id: "f47ac10b-58cc-4372-a567-0e02b2c3d480",
    userId: "550e8400-e29b-41d4-a716-446655440001",
    originalFilename: "sample.exe",
    fileSizeBytes: 2097152,
    inputFileId: ObjectId("507f191e810c19729de860ef"),
    outputFileId: null,
    outputFilename: null,
    status: "processing",
    error: null,
    createdAt: "2024-05-07T11:00:00Z",
    updatedAt: "2024-05-07T11:00:05Z"
  }
]
```

**Indexes:**
```javascript
// Unique on job ID
db.jobs.createIndex({ id: 1 }, { unique: true, name: "uniq_job_id" })

// Fast queries for user's jobs (most common query)
db.jobs.createIndex(
  { userId: 1, createdAt: -1 },
  { name: "jobs_by_user_created" }
)

// Fast queries for jobs by status
db.jobs.createIndex(
  { status: 1, updatedAt: -1 },
  { name: "jobs_by_status_updated" }
)
```

**Job Status Values:**
```
"queued"      - Job created, waiting to be processed
"processing"  - Job actively being analyzed
"completed"   - Job finished successfully
"failed"      - Job encountered an error
```

**Operations:**
```javascript
// Create new job
db.jobs.insertOne({
  id: uuid(),
  userId: "550e8400-e29b-41d4-a716-446655440000",
  originalFilename: "malware.exe",
  fileSizeBytes: 5242880,
  inputFileId: GridFS_ObjectId,
  outputFileId: null,
  outputFilename: null,
  status: "queued",
  error: null,
  createdAt: new Date().toISOString(),
  updatedAt: new Date().toISOString()
})

// Find user's jobs
db.jobs.find({ userId: "550e8400-e29b-41d4-a716-446655440000" })
  .sort({ createdAt: -1 })

// Find single job (with access control)
db.jobs.findOne({
  id: "f47ac10b-58cc-4372-a567-0e02b2c3d479",
  userId: "550e8400-e29b-41d4-a716-446655440000"
})

// Update job status
db.jobs.updateOne(
  { id: "f47ac10b-58cc-4372-a567-0e02b2c3d479" },
  {
    $set: {
      status: "completed",
      outputFileId: ObjectId(...),
      outputFilename: "malware-deobfuscated.exe",
      updatedAt: new Date().toISOString()
    }
  }
)

// Find all jobs with status "processing"
db.jobs.find({ status: "processing" })
  .sort({ updatedAt: -1 })
```

### Artifacts Collection (Future)

```javascript
{
  _id: ObjectId,
  artifactId: "uuid",
  sha256: "a1b2c3d4...",  // SHA256 hash of binary
  fileSizeBytes: 5242880,
  fileType: "PE32",
  createdAt: "2024-05-07T10:30:00Z"
}

// Index: Unique on sha256
db.artifacts.createIndex(
  { sha256: 1 },
  { unique: true, name: "uniq_sha256" }
)
```

### Reports Collection (Future)

```javascript
{
  _id: ObjectId,
  reportId: "uuid",
  artifactId: "artifact-uuid",
  version: 1,
  analysisResults: {
    deobfuscatedCode: "...",
    detectedPatterns: [],
    confidence: 0.95,
    ...
  },
  createdAt: "2024-05-07T10:30:00Z"
}

// Index: Unique on (artifactId, version)
db.reports.createIndex(
  { artifactId: 1, version: 1 },
  { unique: true, name: "uniq_report_version" }
)
```

## GridFS for File Storage

### What is GridFS?

GridFS is MongoDB's solution for storing large files (> 16MB limit for single document):

```
Large File (20MB)
       ↓
    Divides into chunks (256KB each)
       ↓
fs.files collection
└─ Stores metadata: filename, size, upload date, etc.

fs.chunks collection
├─ Chunk 1 (256KB)
├─ Chunk 2 (256KB)
├─ Chunk 3 (256KB)
└─ ... more chunks ...
```

### Architecture Diagram

```
Application Code
       ↓
GridFSBucket (from mongodb driver)
       ├─ openUploadStream()   → Upload file
       ├─ openDownloadStream() → Download file
       ├─ delete()             → Delete file
       └─ find()               → Find files
       ↓
MongoDB Collections
├─ fs.files (metadata)
│  {
│    _id: ObjectId,
│    filename: "job-id-malware.exe",
│    length: 5242880,
│    chunkSize: 262144,
│    uploadDate: ISODate,
│    metadata: { jobId, userId, type }
│  }
│
└─ fs.chunks (binary data)
   {
     _id: ObjectId,
     files_id: ObjectId,      // Points to fs.files
     n: 0,                    // Chunk number
     data: BinData(262144)    // 256KB of actual data
   }
```

### GridFS Operations

#### Upload File

```javascript
// In lib/jobs/store.js
export async function saveInputFileForUser(userId, jobId, filename, buffer) {
  const bucket = await getGridFSBucket();
  
  // Create upload stream
  const uploadStream = bucket.openUploadStream(
    `${jobId}-${safeName}`,  // filename
    {
      metadata: {
        jobId,
        userId,
        type: 'input',
        originalFilename: filename
      }
    }
  );
  
  // Wait for upload to complete
  await new Promise((resolve, reject) => {
    uploadStream.on('finish', resolve);    // Success
    uploadStream.on('error', reject);      // Error
    uploadStream.end(buffer);              // Send data
  });
  
  // Return the file ID for storing in job document
  return uploadStream.id;  // ObjectId
}

// Timeline:
// 1. Create upload stream
// 2. Write buffer (file data) to stream
// 3. Wait for 'finish' event (all chunks written)
// 4. Return ObjectId to store in database
```

#### Download File

```javascript
// In app/api/jobs/[id]/download/route.js
async function downloadFile(fileId) {
  const bucket = await getGridFSBucket();
  
  // Create download stream
  const downloadStream = bucket.openDownloadStream(fileId);
  
  // Collect all chunks
  const chunks = [];
  for await (const chunk of downloadStream) {
    chunks.push(chunk);
  }
  
  // Combine chunks into single buffer
  const data = Buffer.concat(chunks);
  
  // Send to browser
  return new Response(data, {
    headers: {
      'Content-Type': 'application/octet-stream',
      'Content-Disposition': 'attachment; filename="output.exe"'
    }
  });
}

// Timeline:
// 1. Open download stream for file ID
// 2. Read chunks sequentially (backpressure handled automatically)
// 3. Combine chunks into buffer
// 4. Send to browser as download
```

#### Delete File

```javascript
// In cleanup code
const bucket = await getGridFSBucket();
await bucket.delete(fileId);

// Removes from both fs.files and fs.chunks collections
```

#### List Files

```javascript
const bucket = await getGridFSBucket();
const files = await bucket.find({ 'metadata.userId': userId }).toArray();

// Returns array of file documents:
[
  {
    _id: ObjectId(...),
    filename: "job-1-malware.exe",
    length: 5242880,
    chunkSize: 262144,
    uploadDate: ISODate(...),
    metadata: { jobId, userId, type: 'input' }
  },
  ...
]
```

### GridFS Bucket Names

```javascript
// In lib/database/mongodb.js
export async function getGridFSBucket() {
  const db = await getDb();
  return new GridFSBucket(db, { bucketName: 'uploads' });
}

// Creates collections:
// - uploads.files (metadata)
// - uploads.chunks (binary data)

// Multiple buckets can exist:
// - uploads.files / uploads.chunks (input files)
// - reports.files / reports.chunks (generated reports)
```

### File Metadata Structure

```javascript
// When storing in GridFS:
bucket.openUploadStream(filename, {
  metadata: {
    jobId: "550e8400-e29b-41d4-a716-446655440000",
    userId: "550e8400-e29b-41d4-a716-446655440001",
    type: "input",  // "input" or "output"
    originalFilename: "malware.exe"
  }
})

// Stored in fs.files collection
// Accessible in queries and useful for filtering
```

## Indexes

### Index Strategy

Indexes make queries fast by creating a sorted data structure:

```
Without Index:
  Query: Find job by userId
  Operation: Scan ALL job documents ❌ Slow
  
With Index on userId:
  Query: Find job by userId
  Operation: Use B-tree to jump to right position ✓ Fast
```

### Active Indexes

```javascript
// users collection
1. { id: 1 } UNIQUE
   Purpose: Fast lookup by application ID
   Used in: getSessionUser()

2. { email: 1 } UNIQUE
   Purpose: Fast lookup during login
   Used in: login API, user creation (check duplicate)

// jobs collection
1. { id: 1 } UNIQUE
   Purpose: Fast single job lookup
   Used in: findJobByIdForUser()

2. { userId: 1, createdAt: -1 } COMPOUND
   Purpose: Fast lookup of user's jobs in reverse chronological order
   Used in: listJobsByUser()
   Query pattern:
     db.jobs.find({ userId: X }).sort({ createdAt: -1 })

3. { status: 1, updatedAt: -1 } COMPOUND
   Purpose: Find jobs by status (for job simulation)
   Used in: advanceJobStates()

// GridFS collections (automatic)
- uploads.files: Index on { filename: 1, uploadDate: -1 }
- uploads.chunks: Index on { files_id: 1, n: 1 } UNIQUE
```

### Create/View Indexes

```javascript
// List all indexes on a collection
db.jobs.getIndexes()

// Create an index manually
db.jobs.createIndex(
  { userId: 1, createdAt: -1 },
  { name: "jobs_by_user_created" }
)

// Drop an index
db.jobs.dropIndex("jobs_by_user_created")

// Get index statistics (size, usage)
db.jobs.aggregate([
  { $indexStats: {} }
])
```

### Index Performance Tips

```
Good Index Coverage:
- Equality fields first: { userId: 1, ... }
- Range fields next: { createdAt: -1 }
- Sort fields last if needed

Example:
Query: db.jobs.find({ userId: X, status: Y }).sort({ createdAt: -1 })
Index: { userId: 1, status: 1, createdAt: -1 }
```

## Connection & Authentication

### Connection String

```
mongodb://admin:strongpassword123@localhost:27017/peekaboo?authSource=admin

Parts:
├─ mongodb:// - Protocol
├─ admin - Username
├─ :strongpassword123 - Password
├─ @localhost - Host
├─ :27017 - Port
├─ /peekaboo - Database
└─ ?authSource=admin - Authentication database
```

### Environment Variables

```javascript
// In .env
MONGODB_URI=mongodb://admin:strongpassword123@localhost:27017/peekaboo?authSource=admin
MONGODB_DB_NAME=peekaboo

// In code (lib/database/mongodb.js)
function resolveMongoUri() {
  const configuredUri = process.env.MONGODB_URI?.trim();
  if (configuredUri) {
    return configuredUri;  // Use explicit URI
  }
  
  if (process.env.NODE_ENV === "production") {
    throw new Error("MONGODB_URI must be configured");
  }
  
  // Fallback for development
  return "mongodb://admin:change_me_strong_password@localhost:27017/peekaboo?authSource=admin";
}
```

### Connection Pooling

```javascript
// lib/database/mongodb.js uses connection caching
const mongoCache = {
  client: null,           // Reused across requests
  db: null,               // Reused across requests
  bucket: null,           // GridFS bucket (reused)
  connectPromise: null    // First connection
}

// Benefits:
// - Single TCP connection shared
// - Faster queries (no reconnect overhead)
// - Lower memory usage
```

### Authentication Details

```
Docker Container Setup:
- Root user: admin
- Root password: strongpassword123
- Authentication database: admin
- Target database: peekaboo

When connecting, MongoDB:
1. Connects to admin database
2. Authenticates with admin credentials
3. Switches to peekaboo database
4. Allows operations on peekaboo

Why authSource=admin?
- Root users are stored in admin database
- But they can access any database
- authSource tells MongoDB where to check credentials
```

## Data Persistence

### Ephemeral Storage (Current)

```
Docker Container: peekaboo-mongodb
├─ Data stored in: Container filesystem
├─ Persistence: NO (lost when container stops)
├─ Command: docker run --rm -d ...
└─ Use case: Development & testing
```

When container is removed:
```
docker stop peekaboo-mongodb
docker rm peekaboo-mongodb
→ All data is GONE ❌
```

### Persistent Storage (Recommended)

To keep data between container restarts:

```bash
# Create Docker volume
docker volume create mongodb-data

# Run with volume mount
docker run --rm -d \
  --name peekaboo-mongodb \
  -p 27017:27017 \
  -v mongodb-data:/data/db \
  -e MONGO_INITDB_ROOT_USERNAME=admin \
  -e MONGO_INITDB_ROOT_PASSWORD=strongpassword123 \
  mongo:7

# Data persists at /var/lib/docker/volumes/mongodb-data/_data
```

When container is removed:
```
docker stop peekaboo-mongodb
docker rm peekaboo-mongodb
→ Data PERSISTS in volume ✓

# Restart container (data still there)
docker run --rm -d \
  --name peekaboo-mongodb \
  -v mongodb-data:/data/db \
  ... (same settings)
```

### Backup & Restore

```bash
# Backup all data
docker exec peekaboo-mongodb mongodump \
  -u admin -p strongpassword123 \
  --authenticationDatabase admin \
  --out /tmp/backup

# Export backup from container
docker cp peekaboo-mongodb:/tmp/backup ./local-backup

# Import backup
docker exec peekaboo-mongodb mongorestore \
  -u admin -p strongpassword123 \
  --authenticationDatabase admin \
  /tmp/backup

# Backup single collection
docker exec peekaboo-mongodb mongoexport \
  -u admin -p strongpassword123 \
  --authenticationDatabase admin \
  -d peekaboo -c jobs \
  -o /tmp/jobs-backup.json

# Restore single collection
docker exec peekaboo-mongodb mongoimport \
  -u admin -p strongpassword123 \
  --authenticationDatabase admin \
  -d peekaboo -c jobs \
  /tmp/jobs-backup.json
```

## Common Operations

### Connect to Database

```bash
# From host machine
mongosh "mongodb://admin:strongpassword123@localhost:27017/peekaboo?authSource=admin"

# From inside container
docker exec -it peekaboo-mongodb mongosh -u admin -p strongpassword123 --authenticationDatabase admin peekaboo
```

### Query Examples

```javascript
// Find all users
db.users.find()

// Find specific user
db.users.findOne({ email: "user@example.com" })

// Find user's jobs
db.jobs.find({ userId: "550e8400-e29b-41d4-a716-446655440000" })
  .sort({ createdAt: -1 })

// Count jobs
db.jobs.countDocuments({ userId: "550e8400-e29b-41d4-a716-446655440000" })

// Find completed jobs
db.jobs.find({ status: "completed" })

// Update multiple documents
db.jobs.updateMany(
  { status: "processing" },
  { $set: { status: "queued" } }
)

// Delete old jobs (before specific date)
db.jobs.deleteMany({
  createdAt: { $lt: new Date("2024-01-01") }
})

// Aggregation (group jobs by status)
db.jobs.aggregate([
  { $group: { _id: "$status", count: { $sum: 1 } } }
])

// Text search (if indexes created)
db.jobs.find({ $text: { $search: "malware" } })
```

### Database Maintenance

```javascript
// Compact database (reclaim space)
db.runCommand({ compact: "jobs" })

// Get database stats
db.stats()

// Get collection stats
db.jobs.stats()

// Validate collection
db.jobs.validate()

// Rebuild indexes
db.jobs.reIndex()
```

## Monitoring & Maintenance

### Monitor Connection Status

```bash
# Check if MongoDB is running
docker ps | grep peekaboo-mongodb

# Check logs
docker logs peekaboo-mongodb

# Real-time logs
docker logs -f peekaboo-mongodb
```

### Monitor Database Activity

```javascript
// Open multiple connections
mongosh "mongodb://..."

// In one session, run a slow operation
db.jobs.aggregate([...])

// In another session, view current operations
db.currentOp()

// Kill a slow operation
db.killOp(opid)
```

### Monitor Disk Usage

```bash
# Check MongoDB container size
docker exec peekaboo-mongodb du -sh /data/db

# Check volume size
docker volume inspect mongodb-data
```

### Performance Tuning

```javascript
// Add indexes for common queries
db.jobs.createIndex({ userId: 1, createdAt: -1 })

// Check if query uses index
db.jobs.find({ userId: "..." }).explain("executionStats")

// Monitor slow queries (set profiling)
db.setProfilingLevel(1, { slowms: 100 })
db.system.profile.find().limit(5).pretty()
```

## Troubleshooting

### Issue: "Authentication failed" Error

**Cause**: Wrong credentials or database mismatch

```bash
# Check credentials work
docker exec peekaboo-mongodb mongosh \
  -u admin -p strongpassword123 \
  --authenticationDatabase admin

# Verify database exists
show databases

# Switch to peekaboo database
use peekaboo
```

**Solution**: Ensure password matches (no special characters)

### Issue: "Connection refused" Error

**Cause**: MongoDB container not running

```bash
# Start container
docker run --rm -d \
  --name peekaboo-mongodb \
  -p 27017:27017 \
  mongo:7

# Wait a few seconds for startup
sleep 5

# Test connection
mongosh "mongodb://localhost:27017"
```

### Issue: "collections not found" or empty collections

**Cause**: Initialization script didn't run

```bash
# Run initialization
docker cp database/init/01-init.js peekaboo-mongodb:/tmp/init.js
docker exec peekaboo-mongodb mongosh \
  -u admin -p strongpassword123 \
  --authenticationDatabase admin \
  /tmp/init.js

# Verify
docker exec peekaboo-mongodb mongosh \
  -u admin -p strongpassword123 \
  --authenticationDatabase admin \
  peekaboo --quiet --eval "db.getCollectionNames()"
```

### Issue: "File too large" Error

**Cause**: Single document exceeds 16MB (GridFS solves this)

**Solution**: Ensure files are stored using GridFS, not as document fields

```javascript
// ❌ WRONG - stores binary in document
db.jobs.updateOne(
  { id: "..." },
  { $set: { fileData: <binary> } }  // Fails if > 16MB
)

// ✓ CORRECT - uses GridFS
const bucket = await getGridFSBucket();
await bucket.openUploadStream("filename").end(buffer);
// Store ObjectId, not actual data
await db.jobs.updateOne(
  { id: "..." },
  { $set: { inputFileId: ObjectId } }
)
```

### Issue: Slow Queries

**Cause**: Missing indexes or inefficient queries

```javascript
// Explain query execution
db.jobs.find({ userId: "..." }).explain("executionStats")

// Should show:
// ✓ "executionStages": "COLLSCAN" with index
// ❌ "executionStages": "COLLSCAN" without index (slow)

// Add index
db.jobs.createIndex({ userId: 1 })

// Run query again - should be faster
```

### Issue: Out of Disk Space

**Cause**: MongoDB data or logs consuming too much space

```bash
# Check disk usage
du -sh /var/lib/docker/volumes/mongodb-data/_data

# Clean up old backups
rm -rf ./local-backup

# Consider archiving old data
db.jobs.deleteMany({
  createdAt: { $lt: new Date("2024-01-01") }
})
```
