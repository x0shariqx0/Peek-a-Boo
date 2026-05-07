import { promises as fs } from "fs";
import path from "path";
import crypto from "crypto";
import { getCollection, getGridFSBucket } from "@/lib/database/mongodb";

const uploadsDir = path.join(process.cwd(), "uploads");
const outputsDir = path.join(process.cwd(), "outputs");

function shouldSimulateJobs() {
  return process.env.JOB_SIMULATION_ENABLED !== "false";
}

async function ensureArtifactPaths() {
  await fs.mkdir(uploadsDir, { recursive: true });
  await fs.mkdir(outputsDir, { recursive: true });
}

async function jobsCollection() {
  return getCollection("jobs");
}

function toAppJob(job) {
  if (!job) {
    return null;
  }

  return {
    id: job.id,
    userId: job.userId,
    originalFilename: job.originalFilename,
    fileSizeBytes: job.fileSizeBytes,
    inputFileId: job.inputFileId,
    outputFileId: job.outputFileId || null,
    outputFilename: job.outputFilename || null,
    status: job.status || "queued",
    error: job.error || null,
    createdAt: job.createdAt,
    updatedAt: job.updatedAt,
  };
}

function outputNameFromInput(inputName) {
  const ext = path.extname(inputName);
  const base = path.basename(inputName, ext);
  return `${base}-deobfuscated${ext || ".exe"}`;
}

async function ensureOutputArtifact(job) {
  if (!job.inputFileId || job.outputFileId) {
    return job;
  }

  try {
    const bucket = await getGridFSBucket();
    
    // Read input file from GridFS
    const inputStream = bucket.openDownloadStream(job.inputFileId);
    const chunks = [];
    
    for await (const chunk of inputStream) {
      chunks.push(chunk);
    }
    
    const inputBuffer = Buffer.concat(chunks);
    
    // For now, just copy the input as output (since this is simulation)
    const outputFilename = outputNameFromInput(job.originalFilename);
    
    // Upload output to GridFS and wait for completion
    const uploadStream = bucket.openUploadStream(`${job.id}-${outputFilename}`, {
      metadata: {
        jobId: job.id,
        userId: job.userId,
        type: 'output'
      }
    });
    
    await new Promise((resolve, reject) => {
      uploadStream.on('finish', resolve);
      uploadStream.on('error', reject);
      uploadStream.end(inputBuffer);
    });
    
    job.outputFileId = uploadStream.id;
    job.outputFilename = outputFilename;
  } catch (error) {
    job.status = "failed";
    job.error = "Failed to create output artifact.";
  }

  return job;
}

async function advanceJobStates(jobs) {
  if (!shouldSimulateJobs()) {
    return jobs;
  }

  const collection = await jobsCollection();
  const now = Date.now();

  for (const job of jobs) {
    if (job.status === "completed" || job.status === "failed") {
      continue;
    }

    const createdAtMs = new Date(job.createdAt).getTime();
    const elapsedMs = now - createdAtMs;
    let nextStatus = "queued";

    if (elapsedMs >= 12000) {
      nextStatus = "completed";
    } else if (elapsedMs >= 5000) {
      nextStatus = "processing";
    }

    if (nextStatus !== job.status) {
      job.status = nextStatus;
      job.updatedAt = new Date().toISOString();
    }

    if (job.status === "completed" && !job.outputFileId) {
      await ensureOutputArtifact(job);
      job.updatedAt = new Date().toISOString();
    }

    await collection.updateOne(
      { id: job.id },
      {
        $set: {
          status: job.status,
          error: job.error,
          outputFileId: job.outputFileId,
          outputFilename: job.outputFilename,
          updatedAt: job.updatedAt,
        },
      }
    );
  }

  return jobs;
}

export async function createJob({
  id = crypto.randomUUID(),
  userId,
  originalFilename,
  fileSizeBytes,
  inputFileId,
}) {
  const collection = await jobsCollection();
  const nowIso = new Date().toISOString();

  const job = {
    id,
    userId,
    originalFilename,
    fileSizeBytes,
    inputFileId,
    outputFileId: null,
    outputFilename: null,
    status: "queued",
    error: null,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  await collection.insertOne(job);
  return toAppJob(job);
}

export async function listJobsByUser(userId) {
  const collection = await jobsCollection();
  const docs = await collection
    .find({ userId })
    .sort({ createdAt: -1 })
    .toArray();
  const jobs = docs.map(toAppJob);
  return advanceJobStates(jobs);
}

export async function listAllJobs() {
  const collection = await jobsCollection();
  const docs = await collection.find({}).sort({ createdAt: -1 }).toArray();
  const jobs = docs.map(toAppJob);
  return advanceJobStates(jobs);
}

export async function findJobByIdForUser(jobId, userId) {
  const collection = await jobsCollection();
  const doc = await collection.findOne({ id: jobId, userId });
  const job = toAppJob(doc);
  if (!job) {
    return null;
  }

  const [advancedJob] = await advanceJobStates([job]);
  return advancedJob || null;
}

export async function saveInputFileForUser(userId, jobId, filename, buffer) {
  const bucket = await getGridFSBucket();
  const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, "_");
  const uploadStream = bucket.openUploadStream(`${jobId}-${safeName}`, {
    metadata: {
      jobId,
      userId,
      type: 'input',
      originalFilename: filename
    }
  });
  
  await new Promise((resolve, reject) => {
    uploadStream.on('finish', resolve);
    uploadStream.on('error', reject);
    uploadStream.end(buffer);
  });
  
  return uploadStream.id;
}

export async function updateJobFromAnalysisEngine(jobId, update) {
  const allowedFields = [
    "status",
    "error",
    "outputFileId",
    "outputFilename",
    "reportId",
    "analysisStartedAt",
    "analysisCompletedAt",
  ];
  const $set = { updatedAt: new Date().toISOString() };

  for (const field of allowedFields) {
    if (Object.prototype.hasOwnProperty.call(update, field)) {
      $set[field] = update[field];
    }
  }

  const collection = await jobsCollection();
  const updated = await collection.findOneAndUpdate(
    { id: jobId },
    { $set },
    { returnDocument: "after" }
  );

  return toAppJob(updated);
}

export function toPublicJob(job) {
  return {
    id: job.id,
    status: job.status,
    originalFilename: job.originalFilename,
    fileSizeBytes: job.fileSizeBytes,
    hasOutput: Boolean(job.outputFileId),
    outputFilename: job.outputFilename,
    error: job.error,
    createdAt: job.createdAt,
    updatedAt: job.updatedAt,
  };
}
