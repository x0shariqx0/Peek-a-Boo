"use client";

import { useState } from "react";
import { toast } from "sonner";

export function ExecutionLogsCard({ job }) {
  const [copied, setCopied] = useState(false);

  if (!job) return null;

  const isRunning = job.status === "queued" || job.status === "processing";
  const createdTime = new Date(job.createdAt).toLocaleTimeString();
  const updatedTime = new Date(job.updatedAt).toLocaleTimeString();

  // Construct structured timeline logs from real job metadata
  const logs = [
    {
      time: createdTime,
      level: "INFO",
      color: "text-blue-400",
      message: `Job ${job.id} registered in MongoDB store.`,
    },
    {
      time: createdTime,
      level: "STORAGE",
      color: "text-purple-400",
      message: `GridFS binary staged: ${job.originalFilename} (${job.fileSizeBytes ? (job.fileSizeBytes / 1024).toFixed(1) + " KB" : "unknown size"}).`,
    },
  ];

  if (job.status === "queued") {
    logs.push({
      time: updatedTime,
      level: "QUEUE",
      color: "text-amber-400",
      message: `Waiting for analysis-engine worker dispatch slot...`,
    });
  } else if (job.status === "processing") {
    logs.push({
      time: updatedTime,
      level: "STAGE",
      color: "text-cyan-400",
      message: `PE Parser & DIE heuristics running on target binary...`,
    });
    logs.push({
      time: updatedTime,
      level: "LIFTER",
      color: "text-amber-400",
      message: `De-obfuscation pipeline stage in progress.`,
    });
  } else if (job.status === "completed") {
    logs.push({
      time: updatedTime,
      level: "STAGE",
      color: "text-cyan-400",
      message: `PE structure unpacked & Detect It Easy (DIE) scan finalized.`,
    });
    logs.push({
      time: updatedTime,
      level: "SUCCESS",
      color: "text-emerald-400",
      message: `Analysis completed successfully. JSON report and output artifacts generated.`,
    });
  } else if (job.status === "failed") {
    logs.push({
      time: updatedTime,
      level: "ERROR",
      color: "text-red-400",
      message: `Execution halted: ${job.error || "Analysis pipeline returned non-zero exit code."}`,
    });
  }

  const rawTextLogs = logs
    .map((l) => `[${l.time}] [${l.level}] ${l.message}`)
    .join("\n");

  const handleCopyLogs = async () => {
    try {
      await navigator.clipboard.writeText(rawTextLogs);
      setCopied(true);
      toast.success("Execution logs copied to clipboard!");
      setTimeout(() => setCopied(false), 2000);
    } catch {
      toast.error("Failed to copy logs to clipboard.");
    }
  };

  return (
    <div className="mt-6 rounded-lg border border-red-600/60 bg-gradient-to-b from-black to-zinc-900 shadow-xl overflow-hidden">
      {/* Terminal Title Bar */}
      <div className="flex items-center justify-between border-b border-zinc-800 bg-zinc-950 px-4 py-3">
        <div className="flex items-center gap-2">
          <div className="flex gap-1.5">
            <span className="h-3 w-3 rounded-full bg-red-500/80 inline-block" />
            <span className="h-3 w-3 rounded-full bg-amber-500/80 inline-block" />
            <span className="h-3 w-3 rounded-full bg-emerald-500/80 inline-block" />
          </div>
          <span className="ml-2 font-mono text-xs font-semibold text-zinc-300">
            analysis-engine.log — {job.originalFilename}
          </span>
        </div>

        <div className="flex items-center gap-3">
          {isRunning ? (
            <span className="inline-flex items-center gap-1.5 text-xs text-amber-400">
              <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-ping" />
              Live Streaming
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs text-zinc-500">
              Stream Closed
            </span>
          )}

          <button
            onClick={handleCopyLogs}
            className="rounded border border-zinc-700 bg-zinc-800/80 px-2.5 py-1 text-xs text-zinc-300 hover:border-zinc-500 hover:text-white transition"
          >
            {copied ? "Copied" : "Copy Logs"}
          </button>
        </div>
      </div>

      {/* Terminal Body */}
      <div className="bg-zinc-950 p-4 font-mono text-xs text-zinc-300 space-y-1.5 overflow-x-auto max-h-72">
        {logs.map((entry, idx) => (
          <div key={idx} className="flex items-start gap-2 leading-relaxed">
            <span className="text-zinc-600 select-none">[{entry.time}]</span>
            <span className={`font-semibold ${entry.color}`}>[{entry.level}]</span>
            <span className="text-zinc-300">{entry.message}</span>
          </div>
        ))}
        {isRunning && (
          <div className="flex items-center gap-2 pt-1 text-zinc-500 animate-pulse">
            <span>&gt;</span>
            <span>Awaiting pipeline emitter signal...</span>
          </div>
        )}
      </div>
    </div>
  );
}
