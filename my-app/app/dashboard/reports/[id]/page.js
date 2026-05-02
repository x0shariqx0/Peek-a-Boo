"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";

function statusClass(status) {
  if (status === "completed") return "text-green-400";
  if (status === "failed") return "text-red-400";
  if (status === "processing") return "text-yellow-400";
  return "text-gray-300";
}

export default function ReportDetailsPage() {
  const params = useParams();
  const jobId = useMemo(() => {
    const idValue = params?.id;
    return Array.isArray(idValue) ? idValue[0] : idValue;
  }, [params]);

  const [job, setJob] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!jobId) return;

    let isMounted = true;

    async function loadJob() {
      try {
        const response = await fetch(`/api/jobs/${jobId}`, { cache: "no-store" });
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data?.message || "Failed to load report.");
        }

        if (isMounted) {
          setJob(data.job || null);
          setError("");
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || "Failed to load report.");
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadJob();
    const interval = setInterval(loadJob, 4000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [jobId]);

  const canDownloadArtifact = job?.status === "completed" && job?.hasOutput;

  return (
    <div className="px-8 py-10">
      <div className="mb-8">
        <p className="text-xs uppercase tracking-widest text-gray-500">Report</p>
        <h2 className="mt-1 text-3xl font-bold tracking-wide">{jobId}</h2>
      </div>

      {isLoading ? (
        <p className="text-sm text-gray-400">Loading report...</p>
      ) : error ? (
        <p className="text-sm text-red-400">{error}</p>
      ) : !job ? (
        <p className="text-sm text-gray-400">Report not found.</p>
      ) : (
        <>
          <div className="rounded-lg border border-red-600 bg-gradient-to-b from-black to-zinc-900 p-5">
            <h3 className="text-lg font-semibold">Summary</h3>
            <div className="mt-4 space-y-2 text-sm text-gray-300">
              <p className={statusClass(job.status)}>Status: {job.status}</p>
              <p>Input File: {job.originalFilename}</p>
              <p>Created At: {new Date(job.createdAt).toLocaleString()}</p>
              <p>Last Updated: {new Date(job.updatedAt).toLocaleString()}</p>
              <p>Artifact Ready: {job.hasOutput ? "Yes" : "No"}</p>
            </div>
            {job.error && (
              <p className="mt-3 text-sm text-red-400">Error: {job.error}</p>
            )}
          </div>

          <div className="mt-5 rounded-lg border border-red-600 bg-gradient-to-b from-black to-zinc-900 p-5">
            <h3 className="text-lg font-semibold">Exports</h3>
            <p className="mt-3 text-sm text-gray-400">
              Export report data and related artifacts for documentation.
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              <a
                href={`/api/jobs/${job.id}/report`}
                className="rounded border border-zinc-700 px-4 py-2 text-sm hover:border-red-600/60 hover:bg-red-600/5"
              >
                Download JSON Report
              </a>
              {canDownloadArtifact ? (
                <a
                  href={`/api/jobs/${job.id}/download`}
                  className="rounded bg-red-600 px-4 py-2 text-sm font-medium hover:bg-red-700"
                >
                  Download Output Artifact
                </a>
              ) : (
                <button
                  disabled
                  className="rounded border border-zinc-700 px-4 py-2 text-sm text-gray-500"
                >
                  Download Output Artifact
                </button>
              )}
            </div>
          </div>
        </>
      )}

      <div className="mt-6 flex gap-6">
        <Link href="/dashboard/reports" className="text-sm text-red-300 hover:underline">
          Back to Reports
        </Link>
        <Link href="/dashboard/jobs" className="text-sm text-red-300 hover:underline">
          My Jobs
        </Link>
      </div>
    </div>
  );
}

