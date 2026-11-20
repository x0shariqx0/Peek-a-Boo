"use client";

import Link from "next/link";
import useSWR from "swr";
import { fetcher } from "@/lib/api/fetcher";
import { JobTableSkeleton } from "@/ui/skeleton";
import { useJobStream } from "@/lib/hooks/use-job-stream";

function statusClass(status) {
  if (status === "completed") return "text-emerald-400 bg-emerald-950/40 border-emerald-800";
  if (status === "failed") return "text-red-400 bg-red-950/40 border-red-800";
  if (status === "processing") return "text-amber-400 bg-amber-950/40 border-amber-800";
  return "text-zinc-300 bg-zinc-900 border-zinc-800";
}

export default function JobsPage() {
  // Real-time SSE live updates with completion toast notifications
  const { isConnected } = useJobStream({ showToasts: true });

  const { data, error, isLoading } = useSWR("/api/jobs", fetcher, {
    // If any job is currently queued or processing, poll every 3 seconds as a resilient fallback
    refreshInterval: (latestData) => {
      const jobList = latestData?.jobs || latestData?.data?.jobs || [];
      const hasActive = jobList.some(
        (j) => j.status === "queued" || j.status === "processing"
      );
      return hasActive ? 3000 : 0;
    },
    revalidateOnFocus: true,
  });

  const jobs = data?.jobs || data?.data?.jobs || [];

  return (
    <div className="px-8 py-10">
      <div className="mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-3">
            <h2 className="text-3xl font-bold tracking-wide">My Jobs</h2>
            {isConnected ? (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 animate-pulse" />
                Live SSE
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-700 bg-zinc-800/60 px-2.5 py-0.5 text-xs text-zinc-400">
                Polling
              </span>
            )}
          </div>
          <p className="mt-2 text-sm text-gray-400">
            Track every submitted binary analysis task with real-time status streaming.
          </p>
        </div>
        <Link
          href="/dashboard/new-analysis"
          className="rounded bg-red-600 px-4 py-2 text-sm font-medium hover:bg-red-700 transition-colors self-start md:self-auto"
        >
          + New Analysis
        </Link>
      </div>

      <div className="overflow-hidden rounded-lg border border-red-600/60 bg-gradient-to-b from-black to-zinc-900 shadow-2xl">
        {isLoading ? (
          <div className="p-6">
            <JobTableSkeleton />
          </div>
        ) : error ? (
          <div className="p-6 text-sm text-red-400">
            Failed to load jobs: {error.message}
          </div>
        ) : jobs.length === 0 ? (
          <div className="p-8 text-center text-sm text-gray-400">
            No analysis jobs found.{" "}
            <Link
              href="/dashboard/new-analysis"
              className="text-red-400 hover:underline ml-1"
            >
              Submit your first PE binary
            </Link>
          </div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-800 bg-zinc-950/80 text-gray-300">
              <tr>
                <th className="px-5 py-3">Job ID</th>
                <th className="px-5 py-3">File</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Created At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-900">
              {jobs.map((job) => (
                <tr
                  key={job.id}
                  className="hover:bg-zinc-900/40 transition-colors text-gray-200"
                >
                  <td className="px-5 py-3.5 font-mono text-xs">
                    <Link
                      href={`/dashboard/jobs/${job.id}`}
                      className="text-red-400 hover:text-red-300 hover:underline"
                    >
                      {job.id}
                    </Link>
                  </td>
                  <td className="px-5 py-3.5 font-medium">{job.originalFilename}</td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border ${statusClass(
                        job.status
                      )}`}
                    >
                      {job.status === "processing" && (
                        <span className="h-1.5 w-1.5 rounded-full bg-amber-400 animate-ping mr-1.5" />
                      )}
                      {job.status}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-gray-400">
                    {new Date(job.createdAt).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
