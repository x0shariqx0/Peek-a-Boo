"use client";

import Link from "next/link";
import { useMemo } from "react";
import useSWR from "swr";
import { fetcher } from "@/lib/api/fetcher";
import { useJobStream } from "@/lib/hooks/use-job-stream";
import { useParams } from "next/navigation";

function statusClass(status) {
  if (status === "completed") return "text-ok";
  if (status === "failed") return "text-err";
  if (status === "processing") return "text-warn";
  return "text-fg-1";
}

export default function ReportDetailsPage() {
  const params = useParams();
  const jobId = useMemo(() => {
    const idValue = params?.id;
    return Array.isArray(idValue) ? idValue[0] : idValue;
  }, [params]);

  // Same cache as the job page; the shared live stream refreshes it.
  const { data, error: loadError, isLoading } = useSWR(jobId ? `/api/jobs/${jobId}` : null, fetcher);
  useJobStream({ jobId, enabled: Boolean(jobId), showToasts: false });
  const job = data?.job || null;
  const error = loadError ? loadError.message || "Failed to load report." : "";

  const canDownloadArtifact = job?.status === "completed" && job?.hasOutput;

  return (
    <div className="px-6 py-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold">{jobId}</h1>
      </div>

      {isLoading ? (
        <p className="text-sm text-fg-2">Loading report...</p>
      ) : error ? (
        <p role="alert" className="text-sm text-err">{error}</p>
      ) : !job ? (
        <p className="text-sm text-fg-2">Report not found.</p>
      ) : (
        <>
          <div className="rounded-lg border border-line bg-bg-1 p-5">
            <h2 className="text-base font-semibold">Summary</h2>
            <div className="mt-4 space-y-2 text-sm text-fg-1">
              <p className={statusClass(job.status)}>Status: {job.status}</p>
              <p>Input File: {job.originalFilename}</p>
              <p>Created At: {new Date(job.createdAt).toLocaleString()}</p>
              <p>Last Updated: {new Date(job.updatedAt).toLocaleString()}</p>
              <p>Artifact Ready: {job.hasOutput ? "Yes" : "No"}</p>
            </div>
            {job.error && (
              <p role="alert" className="mt-3 break-words text-sm text-err">Error: {job.error}</p>
            )}
          </div>

          <div className="mt-5 rounded-lg border border-line bg-bg-1 p-5">
            <h2 className="text-base font-semibold">Exports</h2>
            <p className="mt-3 text-sm text-fg-2">
              Export report data and related artifacts for documentation.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <a
                href={`/api/jobs/${job.id}/report`}
                className="rounded border border-line-strong px-4 py-2 text-sm hover:border-line-strong hover:bg-bg-hover"
              >
                Download JSON Report
              </a>
              {canDownloadArtifact ? (
                <a
                  href={`/api/jobs/${job.id}/download`}
                  className="pkb-press pkb-blade rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-press"
                >
                  Download Output Artifact
                </a>
              ) : (
                <button
                  disabled
                  className="rounded border border-line-strong px-4 py-2 text-sm text-fg-muted"
                >
                  Download Output Artifact
                </button>
              )}
            </div>
          </div>
        </>
      )}

      <div className="mt-6 flex gap-6">
        <Link href="/dashboard/reports" className="text-sm text-fg-2 transition-colors duration-(--dur-fast) hover:text-fg-0">
          Back to Reports
        </Link>
        <Link href="/dashboard/jobs" className="text-sm text-fg-2 transition-colors duration-(--dur-fast) hover:text-fg-0">
          My Jobs
        </Link>
      </div>
    </div>
  );
}

