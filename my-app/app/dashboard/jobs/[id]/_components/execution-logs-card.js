"use client";

import { useState } from "react";
import { toast } from "sonner";

export function ExecutionLogsCard({ job }) {
  const [copied, setCopied] = useState(false);

  if (!job) return null;

  const isRunning =
    job.status === "queued" ||
    job.status === "processing" ||
    ["queued", "submitting", "running", "cancelling", "importing"].includes(job.lift?.state);
  const createdTime = new Date(job.createdAt).toLocaleTimeString();
  const updatedTime = new Date(job.updatedAt).toLocaleTimeString();

  // Construct structured timeline logs from real job metadata
  const logs = [
    {
      time: createdTime,
      level: "INFO",
      color: "text-fg-2",
      message: `Job ${job.id} registered in MongoDB store.`,
    },
    {
      time: createdTime,
      level: "STORAGE",
      color: "text-fg-2",
      message: `GridFS binary staged: ${job.originalFilename} (${job.fileSizeBytes ? (job.fileSizeBytes / 1024).toFixed(1) + " KB" : "unknown size"}).`,
    },
  ];

  if (job.status === "queued") {
    logs.push({
      time: updatedTime,
      level: "QUEUE",
      color: "text-warn",
      message: `Waiting for analysis-engine worker dispatch slot...`,
    });
  } else if (job.status === "processing") {
    logs.push({
      time: updatedTime,
      level: "STAGE",
      color: "text-fg-2",
      message: `PE Parser & DIE heuristics running on target binary...`,
    });
  } else if (job.status === "completed") {
    logs.push({
      time: updatedTime,
      level: "STAGE",
      color: "text-fg-2",
      message: `PE structure unpacked & Detect It Easy (DIE) scan finalized.`,
    });
    logs.push({
      time: updatedTime,
      level: "SUCCESS",
      color: "text-ok",
      message: `Analysis completed successfully. JSON report and output artifacts generated.`,
    });
  } else if (job.status === "failed") {
    logs.push({
      time: updatedTime,
      level: "ERROR",
      color: "text-err",
      message: `Execution halted: ${job.error || "Analysis pipeline returned non-zero exit code."}`,
    });
  }

  // Lift stage: real state from the engine job (no placeholder).
  const lift = job.lift;
  if (lift?.requested) {
    const liftTime = new Date(lift.finishedAt || lift.startedAt || lift.submittedAt || job.updatedAt).toLocaleTimeString();
    const color =
      lift.state === "completed" ? "text-ok" : lift.state === "failed" || lift.state === "rejected" ? "text-err" : "text-warn";
    let message = `pkb-lift ${lift.state}`;
    if (lift.progress?.phase && !["completed", "failed", "cancelled", "rejected"].includes(lift.state)) {
      message += ` (phase ${lift.progress.phase}${lift.progress.round ? `, round ${lift.progress.round}` : ""})`;
    }
    if (lift.root?.va || lift.root?.strategy === "dll") {
      message += ` · root ${lift.root.strategy === "dll" ? "--dll" : `${lift.root.va} (${lift.root.strategy})`}`;
    }
    if (lift.liftReport?.functions != null) message += ` · ${lift.liftReport.functions} functions`;
    if (lift.durationS != null) message += ` · ${lift.durationS.toFixed(1)}s`;
    if (lift.error?.reason) message += ` · ${lift.error.reason}`;
    logs.push({ time: liftTime, level: "LIFTER", color, message });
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
    <div className="mt-6 rounded-lg border border-line bg-bg-1 overflow-hidden">
      {/* Terminal Title Bar */}
      <div className="flex h-9 items-center justify-between gap-3 border-b border-line bg-bg-2 px-4">
        <div className="flex min-w-0 items-center gap-2">
          <span className="truncate font-mono text-xs font-semibold text-fg-1" title={job.originalFilename}>
            analysis-engine.log — {job.originalFilename}
          </span>
        </div>

        <div className="flex items-center gap-3">
          {isRunning ? (
            <span className="inline-flex items-center gap-1.5 text-xs text-fg-1">
              <span className="pkb-live-dot h-1.5 w-1.5 rounded-full bg-accent" />
              Live Streaming
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-xs text-fg-muted">
              Stream Closed
            </span>
          )}

          <button
            onClick={handleCopyLogs}
            className="pkb-press min-w-[5.5rem] rounded-md border border-line-strong bg-bg-1 px-2.5 py-1 text-xs text-fg-1 hover:bg-bg-hover hover:text-fg-0"
          >
            <span key={copied ? "copied" : "copy"} className={`inline-block ${copied ? "pkb-morph text-ok" : ""}`}>
              {copied ? "Copied" : "Copy Logs"}
            </span>
          </button>
        </div>
      </div>

      {/* Terminal Body */}
      <div className="pkb-contain max-h-72 space-y-1 overflow-auto bg-bg-0 p-4 font-mono text-xs text-fg-1">
        {logs.map((entry, idx) => (
          <div key={idx} className="flex items-start gap-2 leading-relaxed">
            <span className="tabular shrink-0 select-none text-fg-faint">[{entry.time}]</span>
            <span className={`shrink-0 font-semibold ${entry.color}`}>[{entry.level}]</span>
            <span className="min-w-0 break-words text-fg-1">{entry.message}</span>
          </div>
        ))}
        {isRunning && (
          <div className="pkb-live-dot flex items-center gap-2 pt-1 text-fg-muted">
            <span>&gt;</span>
            <span>Awaiting pipeline emitter signal...</span>
          </div>
        )}
      </div>
    </div>
  );
}
