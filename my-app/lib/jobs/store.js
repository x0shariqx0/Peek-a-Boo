import { promises as fs } from "fs";
import path from "path";
import crypto from "crypto";

const dataDir = path.join(process.cwd(), "data");
const uploadsDir = path.join(process.cwd(), "uploads");
const outputsDir = path.join(process.cwd(), "outputs");
const jobsFile = path.join(dataDir, "jobs.json");

async function ensurePaths() {
  await fs.mkdir(dataDir, { recursive: true });
  await fs.mkdir(uploadsDir, { recursive: true });
  await fs.mkdir(outputsDir, { recursive: true });
  try {
    await fs.access(jobsFile);
  } catch {
    await fs.writeFile(jobsFile, "[]", "utf8");
  }
}

async function readJobs() {
  await ensurePaths();
  const raw = await fs.readFile(jobsFile, "utf8");
  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeJobs(jobs) {
  await fs.writeFile(jobsFile, JSON.stringify(jobs, null, 2), "utf8");
}

function outputNameFromInput(inputName) {
  const ext = path.extname(inputName);
  const base = path.basename(inputName, ext);
  return `${base}-deobfuscated${ext || ".exe"}`;
}

async function ensureOutputArtifact(job) {
  if (!job.inputPath || job.outputPath) {
    return job;
  }

  const inputAbsPath = path.join(
    /* turbopackIgnore: true */ process.cwd(),
    job.inputPath
  );
  const userOutputDir = path.join(outputsDir, job.userId);
  await fs.mkdir(userOutputDir, { recursive: true });

  const outputName = outputNameFromInput(job.originalFilename);
  const outputAbsPath = path.join(userOutputDir, `${job.id}-${outputName}`);

  try {
    const content = await fs.readFile(inputAbsPath);
    await fs.writeFile(outputAbsPath, content);
    job.outputPath = path.relative(process.cwd(), outputAbsPath);
    job.outputFilename = outputName;
  } catch {
    job.status = "failed";
    job.error = "Failed to create output artifact.";
  }

  return job;
}

async function advanceJobStates(jobs) {
  let hasChanges = false;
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
      hasChanges = true;
    }

    if (job.status === "completed" && !job.outputPath) {
      await ensureOutputArtifact(job);
      job.updatedAt = new Date().toISOString();
      hasChanges = true;
    }
  }

  if (hasChanges) {
    await writeJobs(jobs);
  }

  return jobs;
}

export async function createJob({
  id = crypto.randomUUID(),
  userId,
  originalFilename,
  fileSizeBytes,
  inputPath,
}) {
  const jobs = await readJobs();
  const nowIso = new Date().toISOString();

  const job = {
    id,
    userId,
    originalFilename,
    fileSizeBytes,
    inputPath,
    outputPath: null,
    outputFilename: null,
    status: "queued",
    error: null,
    createdAt: nowIso,
    updatedAt: nowIso,
  };

  jobs.push(job);
  await writeJobs(jobs);
  return job;
}

export async function listJobsByUser(userId) {
  const jobs = await readJobs();
  const advanced = await advanceJobStates(jobs);

  return advanced
    .filter((job) => job.userId === userId)
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

export async function listAllJobs() {
  const jobs = await readJobs();
  const advanced = await advanceJobStates(jobs);
  return advanced.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
}

export async function findJobByIdForUser(jobId, userId) {
  const jobs = await readJobs();
  const advanced = await advanceJobStates(jobs);
  return advanced.find((job) => job.id === jobId && job.userId === userId) || null;
}

export async function saveInputFileForUser(userId, jobId, filename, buffer) {
  await ensurePaths();
  const userUploadDir = path.join(uploadsDir, userId);
  await fs.mkdir(userUploadDir, { recursive: true });
  const safeName = filename.replace(/[^a-zA-Z0-9._-]/g, "_");
  const fileAbsPath = path.join(userUploadDir, `${jobId}-${safeName}`);
  await fs.writeFile(fileAbsPath, buffer);
  return path.relative(process.cwd(), fileAbsPath);
}

export function toPublicJob(job) {
  return {
    id: job.id,
    status: job.status,
    originalFilename: job.originalFilename,
    fileSizeBytes: job.fileSizeBytes,
    hasOutput: Boolean(job.outputPath),
    outputFilename: job.outputFilename,
    error: job.error,
    createdAt: job.createdAt,
    updatedAt: job.updatedAt,
  };
}

export function outputAbsolutePath(job) {
  if (!job.outputPath) {
    return null;
  }
  return path.join(/* turbopackIgnore: true */ process.cwd(), job.outputPath);
}

