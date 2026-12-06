"use client";

import Link from "next/link";
import { useMemo } from "react";
import useSWR from "swr";
import { fetcher } from "@/lib/api/fetcher";
import { useJobStream } from "@/lib/hooks/use-job-stream";

function statusClass(status) {
  if (status === "completed") return "text-ok";
  if (status === "failed") return "text-err";
  if (status === "processing") return "text-warn";
  return "text-fg-1";
}

export default function ReportsPage() {
  // Same cache as the jobs pages; the shared live stream refreshes it.
  const { data, error: loadError, isLoading } = useSWR("/api/jobs", fetcher);
  useJobStream({ showToasts: false });
  const jobs = useMemo(() => data?.jobs || [], [data]);
  const error = loadError ? loadError.message || "Failed to load jobs." : "";

  const reportJobs = useMemo(
    () => jobs.filter((job) => job.status === "completed" || job.status === "failed"),
    [jobs]
  );

  return (
    <div className="px-6 py-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold">Reports</h1>
        <p className="mt-2 text-sm text-fg-2">
          View summary reports generated from analysis jobs.
        </p>
      </div>

      <div className="overflow-hidden rounded-lg border border-line bg-bg-1">
        {isLoading ? (
          <p className="px-4 py-4 text-sm text-fg-2">Loading reports...</p>
        ) : error ? (
          <p role="alert" className="px-4 py-4 text-sm text-err">{error}</p>
        ) : reportJobs.length === 0 ? (
          <p className="px-4 py-4 text-sm text-fg-2">
            No completed jobs yet. Submit a binary from New Analysis.
          </p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-line bg-bg-2 text-dense text-fg-2">
              <tr>
                <th className="px-4 py-3">Job ID</th>
                <th className="px-4 py-3">File</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Created At</th>
                <th className="px-4 py-3">View</th>
              </tr>
            </thead>
            <tbody>
              {reportJobs.map((job) => (
                <tr key={job.id} className="border-b border-line text-fg-0">
                  <td className="px-4 py-3">
                    <Link
                      href={`/dashboard/reports/${job.id}`}
                      className="text-fg-1 underline decoration-line-strong underline-offset-2 transition-colors duration-(--dur-fast) hover:text-fg-0 hover:decoration-fg-muted"
                    >
                      {job.id}
                    </Link>
                  </td>
                  <td className="px-4 py-3">{job.originalFilename}</td>
                  <td className={`px-4 py-3 font-medium ${statusClass(job.status)}`}>
                    {job.status}
                  </td>
                  <td className="px-4 py-3">
                    {new Date(job.createdAt).toLocaleString()}
                  </td>
                  <td className="px-4 py-3">
                    <Link
                      href={`/dashboard/reports/${job.id}`}
                      className="rounded border border-line-strong px-3 py-1.5 text-xs hover:border-line-strong hover:bg-bg-hover"
                    >
                      Open
                    </Link>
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


