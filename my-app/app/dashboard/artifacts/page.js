"use client";

import Link from "next/link";
import { useMemo } from "react";
import useSWR from "swr";
import { fetcher } from "@/lib/api/fetcher";
import { JobTableSkeleton } from "@/ui/skeleton";

function statusClass(status) {
  if (status === "completed") return "text-green-400 bg-green-950/40 border-green-800";
  if (status === "failed") return "text-red-400 bg-red-950/40 border-red-800";
  if (status === "processing") return "text-yellow-400 bg-yellow-950/40 border-yellow-800";
  return "text-gray-300 bg-zinc-900 border-zinc-800";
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
    <div className="px-8 py-10">
      <div className="mb-8">
        <h2 className="text-3xl font-bold tracking-wide">Artifacts & Downloads</h2>
        <p className="mt-2 text-sm text-gray-400">
          Download generated binary and report artifacts for completed analysis tasks.
        </p>
      </div>

        <div className="overflow-hidden rounded-lg border border-red-600 bg-gradient-to-b from-black to-zinc-900 shadow-2xl">
          {isLoading ? (
          <div className="p-6">
            <JobTableSkeleton />
          </div>
          ) : error ? (
          <div className="p-6 text-sm text-red-400">
            Failed to load artifacts: {error.message}
          </div>
          ) : jobsWithArtifacts.length === 0 ? (
          <div className="p-8 text-center text-sm text-gray-400">
            No downloadable artifacts yet. Complete an analysis from{" "}
            <Link href="/dashboard/new-analysis" className="text-red-400 hover:underline">
              New Analysis
            </Link>
            .
          </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-800 bg-zinc-950/80 text-gray-300">
                <tr>
                  <th className="px-5 py-3">Job ID</th>
                  <th className="px-5 py-3">File</th>
                  <th className="px-5 py-3">Status</th>
                  <th className="px-5 py-3">Artifact</th>
                  <th className="px-5 py-3">Download</th>
                </tr>
              </thead>
                <tbody className="divide-y divide-zinc-900">
                  {jobsWithArtifacts.map((job) => (
                        <tr key={job.id} className="hover:bg-zinc-900/40 transition-colors text-gray-200">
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
                                {job.status}
                              </span>
                            </td>
                  <td className="px-5 py-3.5 font-mono text-xs text-zinc-400">
                    {job.outputFilename || `${job.originalFilename}.json`}
                  </td>
                  <td className="px-5 py-3.5">
                    {job.hasOutput ? (
                      <a
                        href={`/api/jobs/${job.id}/download`}
                        className="rounded bg-red-600 px-3 py-1.5 text-xs font-medium hover:bg-red-700 transition-colors inline-block"
                      >
                        Download Binary
                      </a>
                    ) : job.hasReport ? (
                      <a
                        href={`/api/jobs/${job.id}/report?download=1`}
                        className="rounded border border-zinc-700 bg-zinc-800 px-3 py-1.5 text-xs font-medium hover:bg-zinc-700 transition-colors inline-block text-gray-200"
                      >
                        Download Report
                      </a>
                    ) : (
                      <span className="text-xs text-gray-500">Processing...</span>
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
