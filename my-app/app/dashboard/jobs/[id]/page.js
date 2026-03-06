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

export default function JobDetailsPage() {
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
          throw new Error(data?.message || "Failed to load job.");
        }

        if (isMounted) {
          setJob(data.job || null);
          setError("");
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || "Failed to load job.");
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadJob();
    const interval = setInterval(loadJob, 3000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [jobId]);

  const canDownload = job?.status === "completed" && job?.hasOutput;

  return (
    <div className="px-8 py-10">
      <div className="mb-8">
        <p className="text-xs uppercase tracking-widest text-gray-500">Job Details</p>
        <h2 className="mt-1 text-3xl font-bold tracking-wide">{jobId}</h2>
      </div>

      {isLoading ? (
        <p className="text-sm text-gray-400">Loading job details...</p>
      ) : error ? (
        <p className="text-sm text-red-400">{error}</p>
      ) : !job ? (
        <p className="text-sm text-gray-400">Job not found.</p>
      ) : (
        <>
          <div className="grid gap-5 md:grid-cols-2">
            <div className="rounded-lg border border-red-600 bg-gradient-to-b from-black to-zinc-900 p-5">
              <h3 className="text-lg font-semibold">Summary</h3>
              <div className="mt-4 space-y-2 text-sm text-gray-300">
                <p className={statusClass(job.status)}>Status: {job.status}</p>
                <p>Input: {job.originalFilename}</p>
                <p>Submitted: {new Date(job.createdAt).toLocaleString()}</p>
                <p>Last Update: {new Date(job.updatedAt).toLocaleString()}</p>
              </div>
              {job.error && <p className="mt-3 text-sm text-red-400">Error: {job.error}</p>}
            </div>

            <div className="rounded-lg border border-red-600 bg-gradient-to-b from-black to-zinc-900 p-5">
              <h3 className="text-lg font-semibold">Output</h3>
              <p className="mt-4 text-sm text-gray-400">
                {canDownload
                  ? "Output is ready. Download the de-obfuscated binary."
                  : "Download becomes active when the job is completed."}
              </p>
              {canDownload ? (
                <a
                  href={`/api/jobs/${job.id}/download`}
                  className="mt-4 inline-block rounded bg-red-600 px-4 py-2 text-sm font-medium hover:bg-red-700"
                >
                  Download De-obfuscated Binary
                </a>
              ) : (
                <button
                  disabled
                  className="mt-4 rounded border border-zinc-700 px-4 py-2 text-sm text-gray-500"
                >
                  Download De-obfuscated Binary
                </button>
              )}
            </div>
          </div>

          <div className="mt-5 rounded-lg border border-red-600 bg-gradient-to-b from-black to-zinc-900 p-5">
            <h3 className="text-lg font-semibold">Execution Logs</h3>
            <div className="mt-3 rounded border border-zinc-800 bg-zinc-950 p-3 font-mono text-xs text-gray-300">
              [{new Date(job.createdAt).toLocaleTimeString()}] Job accepted{"\n"}
              [{new Date(job.updatedAt).toLocaleTimeString()}] Current state: {job.status}
            </div>
          </div>
        </>
      )}

      <div className="mt-6">
        <Link href="/dashboard/jobs" className="text-sm text-red-300 hover:underline">
          Back to My Jobs
        </Link>
      </div>
    </div>
  );
}
