"use client";

import Link from "next/link";
import useSWR from "swr";
import { fetcher } from "@/lib/api/fetcher";
import { JobTableSkeleton } from "@/ui/skeleton";
import { useJobStream } from "@/lib/hooks/use-job-stream";

function statusClass(status) {
  if (status === "completed") return "text-ok bg-ok/10 border-ok/30";
  if (status === "failed") return "text-err bg-err/10 border-err/30";
  if (status === "processing") return "text-accent-text bg-accent-weak border-accent/30";
  return "text-fg-2 bg-bg-2 border-line";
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
    <div className="px-6 py-6 lg:px-8">
      <div className="mb-6 flex flex-col justify-between gap-4 md:flex-row md:items-center">
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold">My Jobs</h1>
            {isConnected ? (
              <span title="Job status streams over Server-Sent Events" className="inline-flex items-center gap-1.5 rounded-sm border border-line bg-bg-2 px-2 py-0.5 text-xs font-medium text-fg-1">
                <span className="pkb-live-dot h-1.5 w-1.5 rounded-full bg-ok" />
                Live SSE
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-sm border border-line-strong bg-bg-2 px-2.5 py-0.5 text-xs text-fg-2">
                Polling
              </span>
            )}
          </div>
          <p className="mt-2 text-sm text-fg-2">
            Track every submitted binary analysis task with real-time status streaming.
          </p>
        </div>
        <Link
          href="/dashboard/new-analysis"
          className="pkb-press pkb-blade rounded-md bg-accent px-4 py-2 text-sm font-medium text-white hover:bg-accent-press self-start md:self-auto"
        >
          + New Analysis
        </Link>
      </div>

      <div className="overflow-hidden rounded-lg border border-line bg-bg-1">
        {isLoading ? (
          <div className="p-6">
            <JobTableSkeleton />
          </div>
        ) : error ? (
          <div role="alert" className="p-6 text-sm text-err">
            Failed to load jobs: {error.message}
          </div>
        ) : jobs.length === 0 ? (
          <div className="p-8 text-center text-sm text-fg-2">
            No analysis jobs found.{" "}
            <Link
              href="/dashboard/new-analysis"
              className="text-accent-text hover:underline ml-1"
            >
              Submit your first PE binary
            </Link>
          </div>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line bg-bg-2 text-dense text-fg-2">
              <tr>
                <th className="px-5 py-3">Job ID</th>
                <th className="px-5 py-3">File</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3">Created At</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {jobs.map((job) => (
                <tr
                  key={job.id}
                  className="hover:bg-bg-hover transition-colors text-fg-0"
                >
                  <td className="px-5 py-3.5 font-mono text-xs">
                    <Link
                      href={`/dashboard/jobs/${job.id}`}
                      className="text-fg-1 underline decoration-line-strong underline-offset-2 transition-colors duration-(--dur-fast) hover:text-fg-0 hover:decoration-fg-muted"
                    >
                      {job.id}
                    </Link>
                  </td>
                  <td className="px-5 py-3.5 font-medium">{job.originalFilename}</td>
                  <td className="px-5 py-3.5">
                    <span
                      className={`inline-flex items-center px-2.5 py-0.5 rounded-sm border font-mono text-label uppercase ${statusClass(
                        job.status
                      )}`}
                    >
                      {job.status === "processing" && (
                        <span className="h-1.5 w-1.5 rounded-full bg-warn pkb-live-dot mr-1.5" />
                      )}
                      {job.status}
                    </span>
                  </td>
                  <td className="px-5 py-3.5 text-xs text-fg-2">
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
