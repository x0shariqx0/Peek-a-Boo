import crypto from "crypto";
import http from "http";
import https from "https";
import { getCollection, getGridFSBucket } from "@/lib/database/mongodb";
import { engineToken } from "@/lib/lift/engine";
import { publicLift } from "@/lib/jobs/lift";

// The engine requires `Authorization: Bearer <token>` on every route but
// /health. The token comes from a Docker secret file, never from the client.
function engineAuthHeader() {
  return `Bearer ${engineToken()}`;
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
    stages: job.stages || { triage: true, lift: Boolean(job.lift?.requested) },
    lift: job.lift || null,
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
  lift = null,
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
    stages: { triage: true, lift: Boolean(lift?.requested) },
    lift,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  await collection.insertOne(job);
  return toAppJob(job);
}

export async function listJobsByUser(userId) {
  const collection = await jobsCollection();
  const jobs = await collection
    .find({ userId })
    .sort({ createdAt: -1 })
    .toArray();

  return jobs.map(toAppJob);
}

export async function listAllJobs() {
  const collection = await jobsCollection();
  const jobs = await collection
    .find({})
    .sort({ createdAt: -1 })
    .toArray();

  return jobs.map(toAppJob);
}

export async function findJobByIdForUser(id, userId) {
  const collection = await jobsCollection();
  const job = await collection.findOne({ id, userId });
  return toAppJob(job);
}

/** True if a job with this id exists, whoever owns it (audit only). */
export async function jobExists(id) {
  if (typeof id !== "string") return false;
  const collection = await jobsCollection();
  return (await collection.countDocuments({ id }, { limit: 1 })) > 0;
}

export async function saveInputFileForUser(userId, jobId, originalFilename, buffer) {
  const bucket = await getGridFSBucket();
  const uploadStream = bucket.openUploadStream(originalFilename, {
    metadata: {
      userId,
      jobId,
      type: "input",
      uploadedAt: new Date().toISOString(),
    },
  });

  await new Promise((resolve, reject) => {
    uploadStream.on("finish", resolve);
    uploadStream.on("error", reject);
    uploadStream.end(buffer);
  });

  return uploadStream.id;
}

export async function saveOutputFileForJob(userId, jobId, outputFilename, buffer) {
  const bucket = await getGridFSBucket();
  const uploadStream = bucket.openUploadStream(outputFilename, {
    metadata: {
      userId,
      jobId,
      type: "output",
      savedAt: new Date().toISOString(),
    },
  });

  await new Promise((resolve, reject) => {
    uploadStream.on("finish", resolve);
    uploadStream.on("error", reject);
    uploadStream.end(buffer);
  });

  return uploadStream.id;
}

export async function saveReportForJob(userId, jobId, reportJson) {
  const bucket = await getGridFSBucket();
  const reportBuffer = Buffer.from(JSON.stringify(reportJson, null, 2), "utf-8");
  const uploadStream = bucket.openUploadStream(`${jobId}-report.json`, {
    metadata: {
      userId,
      jobId,
      type: "report",
      savedAt: new Date().toISOString(),
    },
  });

  await new Promise((resolve, reject) => {
    uploadStream.on("finish", resolve);
    uploadStream.on("error", reject);
    uploadStream.end(reportBuffer);
  });

  return uploadStream.id;
}

export async function getReportForJob(reportId) {
  const bucket = await getGridFSBucket();
  const downloadStream = bucket.openDownloadStream(reportId);

  const chunks = [];
  return new Promise((resolve, reject) => {
    downloadStream.on("data", (chunk) => chunks.push(chunk));
    downloadStream.on("end", () => {
      try {
        const buffer = Buffer.concat(chunks);
        resolve(JSON.parse(buffer.toString("utf-8")));
      } catch (e) {
        reject(e);
      }
    });
    downloadStream.on("error", reject);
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

    // Simulation Fallback: Allows testing the UI pipeline even if analysis Docker container is offline
    if (process.env.JOB_SIMULATION_ENABLED === "true") {
      console.log(`[Job ${jobId}] Simulation mode active. Generating report for ${filename}...`);
      await new Promise((r) => setTimeout(r, 2500)); // 2.5s realistic processing pause

      const md5 = crypto.createHash("md5").update(buffer).digest("hex");
      const sha1 = crypto.createHash("sha1").update(buffer).digest("hex");
      const sha256 = crypto.createHash("sha256").update(buffer).digest("hex");

      const mockReport = {
        meta: {
          filename,
          size_bytes: buffer.length,
          generated_at: new Date().toISOString(),
        },
        stages: {
          initial_analysis: {
            pe_headers: {
              hashes: { md5, sha1, sha256 },
              file_header: {
                machine_name: "AMD64 (x64 Windows)",
                time_date_stamp_utc: new Date().toISOString(),
              },
              optional_header: {
                subsystem_name: "Windows GUI",
                address_of_entry_point: "0x140001000",
                linker_version: "14.28",
              },
              security: {
                aslr: true,
                dep_nx: true,
                seh: false,
                cfg: true,
                high_entropy_va: true,
              },
              sections: [
                { name: ".text", virtual_address: "0x1000", virtual_size: 45056, raw_size: 45056, entropy: 6.42 },
                { name: ".rdata", virtual_address: "0xc000", virtual_size: 16384, raw_size: 16384, entropy: 5.12 },
                { name: ".data", virtual_address: "0x10000", virtual_size: 8192, raw_size: 4096, entropy: 2.85 },
                { name: ".pdata", virtual_address: "0x12000", virtual_size: 4096, raw_size: 4096, entropy: 4.21 },
              ],
            },
            capa: {
              status: "success",
              rules: {
                "check for software breakpoints": { meta: { namespace: "anti-analysis/anti-debugging" } },
                "allocate memory": { meta: { namespace: "memory" } },
                "resolve function by hash": { meta: { namespace: "linking/runtime-linking" } },
                "create process": { meta: { namespace: "host-interaction/process/create" } },
                "contain obfuscated strings": { meta: { namespace: "anti-analysis/obfuscation" } },
              },
            },
            die: {
              status: "success",
              detections: [
                { type: "Compiler", name: "Microsoft Visual C/C++ (19.28.29913)" },
                { type: "Linker", name: "Microsoft Linker (14.28.29913)" },
                { type: "Format", name: "PE64 / Executable" },
              ],
            },
            strings: {
              interesting: {
                urls: ["https://discord.com/api", "https://gateway.discord.gg"],
                ips: ["127.0.0.1", "162.159.135.232"],
                file_paths: ["C:\\Windows\\System32\\kernel32.dll", "C:\\Windows\\System32\\user32.dll"],
                registry_keys: ["HKCU\\Software\\Discord"],
                suspicious_apis: ["VirtualAlloc", "CreateProcessW", "WriteProcessMemory"],
              },
            },
          },
        },
      };

      const reportId = await saveReportForJob(userId, jobId, mockReport);
      await collection.updateOne(
        { id: jobId },
        {
          $set: {
            status: "completed",
            reportId,
            updatedAt: new Date().toISOString(),
          },
        }
      );
      console.log(`[Job ${jobId}] Simulated analysis completed.`);
      return;
    }

    // 2. Send to real analysis engine
    const engineUrl =
      process.env.ANALYSIS_ENGINE_URL ||
      (process.env.NODE_ENV === "production"
        ? "http://analysis-engine:3002"
        : "http://localhost:3002");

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
            Authorization: engineAuthHeader(),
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
              return reject(
                new Error(
                  `Analysis engine response exceeded ${
                    MAX_ENGINE_RESPONSE_BYTES / (1024 * 1024)
                  } MB limit`
                )
              );
            }
            data += chunk;
          });
          res.on("end", () => {
            if (res.statusCode < 200 || res.statusCode >= 300) {
              return reject(new Error(`Engine returned ${res.statusCode}: ${data}`));
            }
            try {
              resolve(JSON.parse(data));
            } catch {
              reject(
                new Error(
                  `Failed to parse JSON response from engine (${totalBytes} bytes received)`
                )
              );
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
          reportId,
          updatedAt: new Date().toISOString(),
        },
      }
    );
    console.log(`[Job ${jobId}] Analysis completed successfully.`);
  } catch (error) {
    console.error(`[Job ${jobId}] Analysis failed:`, error);
    let errorMsg = error.message || "Unknown error occurred during analysis.";
    if (error.code === "ENOTFOUND" || error.code === "ECONNREFUSED") {
      const targetUrl = process.env.ANALYSIS_ENGINE_URL || "http://localhost:3002";
      errorMsg = `Analysis engine unreachable at ${targetUrl}. Ensure pe-analyzer container is running on port 3002, or set JOB_SIMULATION_ENABLED=true in .env to test without Docker.`;
    }

    await collection.updateOne(
      { id: jobId },
      {
        $set: {
          status: "failed",
          error: errorMsg,
          updatedAt: new Date().toISOString(),
        },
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
    stages: job.stages || { triage: true, lift: Boolean(job.lift?.requested) },
    lift: publicLift(job.lift),
    createdAt: job.createdAt,
    updatedAt: job.updatedAt,
  };
}
