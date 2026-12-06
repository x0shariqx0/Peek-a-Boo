"use client";

import Link from "next/link";
import { useMemo } from "react";
import useSWR from "swr";
import { fetcher } from "@/lib/api/fetcher";
import { JobTableSkeleton } from "@/ui/skeleton";

function statusClass(status) {
  if (status === "completed") return "text-ok bg-ok/10 border-ok/30";
  if (status === "failed") return "text-err bg-err/10 border-err/30";
  if (status === "processing") return "text-accent-text bg-accent-weak border-accent/30";
  return "text-fg-2 bg-bg-2 border-line";
}

export default function ArtifactsPage() {
  const { data, error, isLoading } = useSWR("/api/jobs", fetcher, {
    revalidateOnFocus: true,
  });

    const jobsWithArtifacts = useMemo(() => {
      const jobs = data?.jobs || data?.data?.jobs || [];
      return jobs.filter((job) => job.hasOutput || job.status === "completed");
    }, [data]);

  return (
    <div className="px-6 py-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold">Artifacts & Downloads</h1>
        <p className="mt-2 text-sm text-fg-2">
          Download generated binary and report artifacts for completed analysis tasks.
        </p>
      </div>

        <div className="overflow-hidden rounded-lg border border-line bg-bg-1">
          {isLoading ? (
          <div className="p-6">
            <JobTableSkeleton />
          </div>
          ) : error ? (
          <div role="alert" className="p-6 text-sm text-err">
            Failed to load artifacts: {error.message}
          </div>
          ) : jobsWithArtifacts.length === 0 ? (
          <div className="p-8 text-center text-sm text-fg-2">
            No downloadable artifacts yet. Complete an analysis from{" "}
            <Link href="/dashboard/new-analysis" className="text-accent-text hover:underline">
              New Analysis
            </Link>
            .
          </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line bg-bg-2 text-dense text-fg-2">
                <tr>
                  <th className="px-5 py-3">Job ID</th>
                  <th className="px-5 py-3">File</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Artifact</th>
                  <th className="px-5 py-3">Download</th>
                </tr>
              </thead>
                <tbody className="divide-y divide-line">
                  {jobsWithArtifacts.map((job) => (
                        <tr key={job.id} className="hover:bg-bg-hover transition-colors text-fg-0">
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
                                {job.status}
                              </span>
                            </td>
                  <td className="px-5 py-3.5 font-mono text-xs text-fg-2">
                    {job.outputFilename || `${job.originalFilename}.json`}
                  </td>
                  <td className="px-5 py-3.5">
                    {job.hasOutput ? (
                      <a
                        href={`/api/jobs/${job.id}/download`}
                        className="pkb-press rounded-md border border-line-strong bg-bg-2 px-3 py-1.5 text-xs font-medium text-fg-0 hover:bg-bg-hover inline-block"
                      >
                        Download Binary
                      </a>
                    ) : job.hasReport ? (
                      <a
                        href={`/api/jobs/${job.id}/report?download=1`}
                        className="rounded border border-line-strong bg-bg-2 px-3 py-1.5 text-xs font-medium hover:bg-bg-hover transition-colors inline-block text-fg-0"
                      >
                        Download Report
                      </a>
                    ) : (
                      <span className="text-xs text-fg-muted">Processing...</span>
                    )}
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
