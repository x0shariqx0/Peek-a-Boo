import { promises as fs } from "fs";
import path from "path";
import crypto from "crypto";
import http from "http";
import https from "https";
import { getCollection, getGridFSBucket } from "@/lib/database/mongodb";

const uploadsDir = path.join(process.cwd(), "uploads");
const outputsDir = path.join(process.cwd(), "outputs");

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
    reportId: job.reportId || null,
    status: job.status || "queued",
    error: job.error || null,
    createdAt: job.createdAt,
    updatedAt: job.updatedAt,
  };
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
    reportId: null,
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
  return docs.map(toAppJob);
}

export async function listAllJobs() {
  const collection = await jobsCollection();
  const docs = await collection.find({}).sort({ createdAt: -1 }).toArray();
  return docs.map(toAppJob);
}

export async function findJobByIdForUser(jobId, userId) {
  const collection = await jobsCollection();
  const doc = await collection.findOne({ id: jobId, userId });
  return toAppJob(doc);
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

export async function saveReportForJob(userId, jobId, reportObj) {
  const bucket = await getGridFSBucket();
  const uploadStream = bucket.openUploadStream(`${jobId}-report.json`, {
    metadata: {
      jobId,
      userId,
      type: 'report'
    }
  });
  
  const buffer = Buffer.from(JSON.stringify(reportObj, null, 2), "utf-8");
  
  await new Promise((resolve, reject) => {
    uploadStream.on('finish', resolve);
    uploadStream.on('error', reject);
    uploadStream.end(buffer);
  });
  
  return uploadStream.id;
}

export async function getReportForJob(reportId) {
  const bucket = await getGridFSBucket();
  const downloadStream = bucket.openDownloadStream(reportId);

  const chunks = [];
  return new Promise((resolve, reject) => {
    downloadStream.on('data', (chunk) => chunks.push(chunk));
    downloadStream.on('end', () => {
      try {
        const buffer = Buffer.concat(chunks);
        resolve(JSON.parse(buffer.toString("utf-8")));
      } catch (e) {
        reject(e);
      }
    });
    downloadStream.on('error', reject);
  });
}

const MAX_ENGINE_RESPONSE_BYTES = 50 * 1024 * 1024; // 50 MB safety limit

export async function runRealAnalysis(jobId, userId, buffer, filename) {
  const collection = await jobsCollection();
  
  try {
    // 1. Mark as processing
    await collection.updateOne(
      { id: jobId },
      { $set: { status: "processing", updatedAt: new Date().toISOString() } }
    );

    // 2. Send to analysis engine
    const engineUrl = process.env.ANALYSIS_ENGINE_URL || "http://analysis-engine:3002";
    const base64Data = buffer.toString("base64");
    const payload = JSON.stringify({ binary_b64: base64Data, filename });

    const isHttps = engineUrl.startsWith("https:");
    const requestModule = isHttps ? https : http;
    const url = new URL(`${engineUrl}/analyze`);

    const reportJson = await new Promise((resolve, reject) => {
      const req = requestModule.request(
        url,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Content-Length": Buffer.byteLength(payload),
          },
          timeout: 1200000, // 20 minutes timeout
        },
        (res) => {
          let data = "";
          let totalBytes = 0;
          res.on("data", (chunk) => {
            totalBytes += chunk.length;
            if (totalBytes > MAX_ENGINE_RESPONSE_BYTES) {
              req.destroy();
              return reject(new Error(`Analysis engine response exceeded ${MAX_ENGINE_RESPONSE_BYTES / (1024 * 1024)} MB limit`));
            }
            data += chunk;
          });
          res.on("end", () => {
            if (res.statusCode < 200 || res.statusCode >= 300) {
              return reject(new Error(`Engine returned ${res.statusCode}: ${data}`));
            }
            try {
              resolve(JSON.parse(data));
            } catch (err) {
              reject(new Error(`Failed to parse JSON response from engine (${totalBytes} bytes received)`));
            }
          });
        }
      );

      req.on("error", (err) => reject(err));
      req.on("timeout", () => {
        req.destroy();
        reject(new Error("Analysis engine request timed out"));
      });

      req.write(payload);
      req.end();
    });

    // 3. Save report to GridFS
    const reportId = await saveReportForJob(userId, jobId, reportJson);

    // 4. Update job to completed
    await collection.updateOne(
      { id: jobId },
      { 
        $set: { 
          status: "completed", 
          reportId: reportId,
          updatedAt: new Date().toISOString() 
        } 
      }
    );
    console.log(`[Job ${jobId}] Analysis completed successfully.`);
  } catch (error) {
    console.error(`[Job ${jobId}] Analysis failed:`, error);
    await collection.updateOne(
      { id: jobId },
      { 
        $set: { 
          status: "failed", 
          error: error.message || "Unknown error occurred during analysis.",
          updatedAt: new Date().toISOString() 
        } 
      }
    );
  }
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
    hasReport: Boolean(job.reportId),
    error: job.error,
    createdAt: job.createdAt,
    updatedAt: job.updatedAt,
  };
}
