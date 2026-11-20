"use client";

import Link from "next/link";
import useSWR from "swr";
import { fetcher } from "@/lib/api/fetcher";
import { Skeleton } from "@/ui/skeleton";

function countByStatus(jobs, status) {
  return jobs.filter((job) => job.status === status).length;
}

function statusBadgeClass(status) {
  if (status === "completed") return "text-green-400 bg-green-950/40 border-green-800";
  if (status === "failed") return "text-red-400 bg-red-950/40 border-red-800";
  if (status === "processing") return "text-yellow-400 bg-yellow-950/40 border-yellow-800";
  return "text-gray-300 bg-zinc-900 border-zinc-800";
}

export default function DashboardPage() {
  const { data, error, isLoading } = useSWR("/api/jobs", fetcher, {
    refreshInterval: (latest) => {
      const jobList = latest?.jobs || latest?.data?.jobs || [];
      const hasActive = jobList.some(
        (j) => j.status === "queued" || j.status === "processing"
      );
      return hasActive ? 3000 : 0;
    },
    revalidateOnFocus: true,
  });

    const jobs = data?.jobs || data?.data?.jobs || [];
    const completedCount = countByStatus(jobs, "completed");
    const failedCount = countByStatus(jobs, "failed");
    const activeCount = countByStatus(jobs, "queued") + countByStatus(jobs, "processing");
    const totalCount = jobs.length;
    const successRate = totalCount > 0 ? Math.round((completedCount / totalCount) * 100) : 0;

  const shortcuts = [
    {
      href: "/dashboard/new-analysis",
      title: "Start New Analysis",
      description: "Upload an executable and submit it for PE de-obfuscation.",
      icon: "⚡",
    },
    {
      href: "/dashboard/jobs",
      title: "Track My Jobs",
      description: "View queued, processing, completed, and failed analysis jobs.",
      icon: "📋",
    },
    {
      href: "/dashboard/artifacts",
      title: "Artifacts & Reports",
      description: "Download JSON reports and de-obfuscated PE binaries.",
      icon: "📦",
    },
  ];

  return (
    <div className="px-8 py-10">
      <div className="mb-8">
        <h2 className="text-3xl font-bold tracking-wide">Dashboard Overview</h2>
        <p className="mt-2 text-sm text-gray-400">
          Automated PE binary static analysis, behavioral detection, and artifact vault.
        </p>
      </div>

          {/* Metrics Grid */}
          <div className="grid gap-4 md:grid-cols-4">
            <div className="rounded-xl border border-zinc-800 bg-gradient-to-b from-zinc-900 to-black p-5 shadow-lg">
              <p className="text-xs uppercase tracking-widest text-gray-400">Total Jobs</p>
              {isLoading ? (
                <Skeleton className="mt-2 h-9 w-16" />
              ) : (
                <p className="mt-2 text-3xl font-bold text-red-500 font-mono">{totalCount}</p>
              )}
            </div>

              <div className="rounded-xl border border-zinc-800 bg-gradient-to-b from-zinc-900 to-black p-5 shadow-lg">
                <p className="text-xs uppercase tracking-widest text-gray-400">Completed</p>
                {isLoading ? (
                  <Skeleton className="mt-2 h-9 w-16" />
                ) : (
                  <p className="mt-2 text-3xl font-bold text-green-400 font-mono">{completedCount}</p>
                )}
              </div>

                <div className="rounded-xl border border-zinc-800 bg-gradient-to-b from-zinc-900 to-black p-5 shadow-lg">
                  <p className="text-xs uppercase tracking-widest text-gray-400">In Queue / Active</p>
                  {isLoading ? (
                    <Skeleton className="mt-2 h-9 w-16" />
                  ) : (
                    <p className="mt-2 text-3xl font-bold text-yellow-400 font-mono flex items-center gap-2">
                      {activeCount}
                      {activeCount > 0 && (
                        <span className="h-2 w-2 rounded-full bg-yellow-400 animate-ping" />
                      )}
                    </p>
                  )}
                </div>

                <div className="rounded-xl border border-zinc-800 bg-gradient-to-b from-zinc-900 to-black p-5 shadow-lg">
                  <p className="text-xs uppercase tracking-widest text-gray-400">Success Rate</p>
                  {isLoading ? (
                    <Skeleton className="mt-2 h-9 w-16" />
                  ) : (
                    <p className="mt-2 text-3xl font-bold text-blue-400 font-mono">{successRate}%</p>
                  )}
                </div>
              </div>

                {/* Visual Throughput Bar */}
                {totalCount > 0 && (
                  <div className="mt-4 rounded-xl border border-zinc-800 bg-zinc-950 p-4">
                    <div className="flex justify-between text-xs text-zinc-400 mb-2">
                      <span>Pipeline Throughput Distribution</span>
                      <span>{completedCount} completed · {failedCount} failed · {activeCount} active</span>
                    </div>
                    <div className="h-2.5 w-full bg-zinc-900 rounded-full overflow-hidden flex">
                      <div
                        style={{ width: `${(completedCount / totalCount) * 100}%` }}
                        className="bg-green-500 h-full transition-all"
                        title="Completed"
                      />
                      <div
                        style={{ width: `${(failedCount / totalCount) * 100}%` }}
                        className="bg-red-500 h-full transition-all"
                        title="Failed"
                      />
                      <div
                        style={{ width: `${(activeCount / totalCount) * 100}%` }}
                        className="bg-yellow-500 h-full animate-pulse transition-all"
                        title="Active"
                      />
                    </div>
                  </div>
                )}

                {/* Quick Navigation Cards */}
                <div className="mt-8 rounded-xl border border-zinc-800 bg-gradient-to-b from-zinc-950 to-black p-6 shadow-xl">
                  <h3 className="text-lg font-semibold text-zinc-100">Quick Actions</h3>
                  <div className="mt-4 grid gap-4 md:grid-cols-3">
                    {shortcuts.map((item) => (
                      <Link
                        key={item.href}
                        href={item.href}
                        className="rounded-lg border border-zinc-800 bg-zinc-900/60 p-5 transition hover:border-red-600/60 hover:bg-zinc-900 group"
                      >
                        <div className="flex items-center gap-3">
                          <span className="text-2xl">{item.icon}</span>
                          <p className="font-semibold text-zinc-200 group-hover:text-red-400 transition-colors">
                            {item.title}
                          </p>
                        </div>
                        <p className="mt-2 text-xs text-gray-400 leading-relaxed">{item.description}</p>
                      </Link>
                    ))}
                  </div>
                </div>

                  {/* Recent Jobs Table */}
                  <div className="mt-8 rounded-xl border border-zinc-800 bg-gradient-to-b from-zinc-950 to-black p-6 shadow-xl">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-semibold text-zinc-100">Recent Analysis Jobs</h3>
                      <Link href="/dashboard/jobs" className="text-xs text-red-400 hover:underline">
                        View all →
                      </Link>
                    </div>

                    {isLoading ? (
          <div className="space-y-3">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
                    ) : error ? (
          <p className="text-sm text-red-400">Failed to load recent jobs.</p>
                    ) : jobs.length === 0 ? (
                        <p className="text-sm text-gray-400">
                          No jobs submitted yet. Start by uploading an executable.
                        </p>
                        ) : (
                          <div className="overflow-x-auto">
                            <table className="w-full text-left text-sm">
                              <thead className="border-b border-zinc-800 text-xs uppercase text-zinc-500 font-mono">
                                <tr>
                                  <th className="py-2.5 px-3">Job ID</th>
                                  <th className="py-2.5 px-3">Binary Name</th>
                                  <th className="py-2.5 px-3">Status</th>
                                  <th className="py-2.5 px-3">Created</th>
                                </tr>
                              </thead>
                              <tbody className="divide-y divide-zinc-900">
                                {jobs.slice(0, 5).map((job) => (
                                  <tr key={job.id} className="hover:bg-zinc-900/40 transition-colors">
                                    <td className="py-3 px-3 font-mono text-xs">
                                      <Link
                                        href={`/dashboard/jobs/${job.id}`}
                                        className="text-red-400 hover:underline"
                                      >
                                        {job.id.slice(0, 8)}...
                                      </Link>
                                    </td>
                                    <td className="py-3 px-3 font-medium text-zinc-300">{job.originalFilename}</td>
                                    <td className="py-3 px-3">
                                      <span
                                        className={`inline-flex items-center px-2 py-0.5 rounded-full text-xs font-medium border ${statusBadgeClass(
                                          job.status
                                        )}`}
                                      >
                                        {job.status}
                                      </span>
                                    </td>
                                    <td className="py-3 px-3 text-xs text-zinc-500 font-mono">
                                      {new Date(job.createdAt).toLocaleTimeString()}
                                    </td>
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
        )}
                        </div>
                      </div>
                    );
}
