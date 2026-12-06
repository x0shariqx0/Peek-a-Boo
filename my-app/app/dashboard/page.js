"use client";

import Link from "next/link";
import useSWR from "swr";
import { fetcher } from "@/lib/api/fetcher";
import { Skeleton } from "@/ui/skeleton";

function countByStatus(jobs, status) {
  return jobs.filter((job) => job.status === status).length;
}

function statusBadgeClass(status) {
  if (status === "completed") return "text-ok bg-ok/10 border-ok/30";
  if (status === "failed") return "text-err bg-err/10 border-err/30";
  if (status === "processing") return "text-accent-text bg-accent-weak border-accent/30";
  return "text-fg-2 bg-bg-2 border-line";
}

const createdFormat = new Intl.DateTimeFormat(undefined, { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });

/** Date and time: a time alone hides that a job ran days ago. */
function formatCreated(value) {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? "—" : createdFormat.format(d);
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
      title: "Start new analysis",
      description: "Upload an executable and lift it to readable code.",
      icon: "M13 2 4 14h7l-1 8 9-12h-7l1-8Z",
    },
    {
      href: "/dashboard/jobs",
      title: "Track my jobs",
      description: "View queued, processing, completed, and failed analysis jobs.",
      icon: "M9 4h6M9 4a2 2 0 0 0-2 2H6a1 1 0 0 0-1 1v13a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V7a1 1 0 0 0-1-1h-1a2 2 0 0 0-2-2M9 12h6M9 16h4",
    },
    {
      href: "/dashboard/artifacts",
      title: "Artifacts and reports",
      description: "Download JSON reports and de-obfuscated PE binaries.",
      icon: "M21 8 12 3 3 8v8l9 5 9-5V8ZM3 8l9 5 9-5M12 13v8",
    },
  ];

  const stats = [
    { label: "Total jobs", value: totalCount },
    { label: "Completed", value: completedCount },
    { label: "Queued or active", value: activeCount, live: activeCount > 0 },
    { label: "Success rate", value: `${successRate}%` },
  ];

  // Pipeline share per outcome. Active is neutral ink so it never reads as a second failure red.
  const segments = [
    { key: "completed", label: "completed", count: completedCount, swatch: "bg-ok" },
    { key: "failed", label: "failed", count: failedCount, swatch: "bg-err" },
    { key: "active", label: "active", count: activeCount, swatch: "bg-fg-muted" },
  ].filter((seg) => seg.count > 0);

  return (
    <div className="px-6 py-6 lg:px-8">
      <div className="mb-7">
        <h1 className="text-2xl font-semibold">Dashboard</h1>
        <p className="mt-1 text-sm text-fg-muted">
          Automated PE binary static analysis, behavioral detection, and artifact vault.
        </p>
      </div>

      {/* One stat strip: four readings over the pipeline bar. */}
      <section aria-label="Job summary" className="overflow-hidden rounded-lg border border-line bg-bg-1">
        {/* Spec sheet: cells on a hairline ground (gap-px over the line colour). */}
        <dl className="grid grid-cols-2 gap-px bg-line md:grid-cols-4">
          {stats.map((stat) => (
            <div key={stat.label} className="bg-bg-1 px-5 pb-4 pt-3.5">
              <dt className="text-dense font-medium text-fg-muted">{stat.label}</dt>
              <dd className="mt-1.5 flex h-9 items-center gap-2">
                {isLoading ? (
                  <Skeleton className="h-8 w-16" />
                ) : (
                  <>
                    <span className="tabular font-mono text-3xl font-semibold leading-none tracking-tight text-fg-0">{stat.value}</span>
                    {stat.live && (
                      <span className="pkb-live-dot h-2 w-2 rounded-full bg-accent" aria-label="Jobs running" role="img" />
                    )}
                  </>
                )}
              </dd>
            </div>
          ))}
        </dl>

        {/* Holds the pipeline row's height while jobs load, so the page does not jump. */}
        {isLoading && (
          <div className="border-t border-line px-5 py-4" aria-hidden="true">
            <Skeleton className="h-1.5 w-full rounded-sm" />
            <Skeleton className="mt-2.5 h-5 w-40" />
          </div>
        )}
        {totalCount > 0 && (
          <div className="border-t border-line px-5 py-4">
            <div className="flex h-1.5 w-full gap-0.5 overflow-hidden rounded-sm" role="img" aria-label={segments.map((seg) => `${seg.count} ${seg.label}`).join(", ")}>
              {segments.map((seg) => (
                <div key={seg.key} style={{ flexGrow: seg.count }} className={`h-full basis-0 ${seg.swatch}`} />
              ))}
            </div>
            <ul className="tabular mt-2.5 flex flex-wrap gap-x-5 gap-y-1 text-dense text-fg-2" aria-hidden="true">
              {segments.map((seg) => (
                <li key={seg.key} className="flex items-center gap-1.5">
                  <span className={`h-2 w-2 rounded-full ${seg.swatch}`} />
                  <span><span className="font-semibold text-fg-0">{seg.count}</span> {seg.label}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* Quick actions sit on the page, not inside another panel. */}
      <section className="mt-10" aria-labelledby="quick-actions">
        <h2 id="quick-actions" className="text-base font-semibold text-fg-0">Quick actions</h2>
        {/* One joined panel (hairline ground), not three floating cards. The first
            action is the workflow's start, so it alone carries the crimson mark. */}
        <div className="mt-3 grid gap-px overflow-hidden rounded-lg border border-line bg-line md:grid-cols-3">
          {shortcuts.map((item, i) => (
            <Link
              key={item.href}
              href={item.href}
              className="group relative flex flex-col bg-bg-1 px-5 py-4 transition-colors duration-(--dur-fast) hover:bg-bg-hover"
            >
              <span className="flex items-center gap-3">
                <svg aria-hidden="true" viewBox="0 0 24 24" className={`h-5 w-5 shrink-0 transition-colors duration-(--dur-fast) ${i === 0 ? "text-accent-text" : "text-fg-muted group-hover:text-fg-1"}`} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d={item.icon} /></svg>
                <span className="font-semibold text-fg-0">{item.title}</span>
                <svg aria-hidden="true" viewBox="0 0 16 16" className="ml-auto h-3.5 w-3.5 shrink-0 text-fg-faint transition-[color,transform] duration-(--dur-fast) group-hover:translate-x-0.5 group-hover:text-fg-1" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M6 3.5 10.5 8 6 12.5" /></svg>
              </span>
              <span className="mt-1.5 pl-8 text-sm text-fg-2">{item.description}</span>
            </Link>
          ))}
        </div>
      </section>

      <section className="mt-10" aria-labelledby="recent-jobs">
        <div className="mb-3 flex items-baseline justify-between gap-4">
          <h2 id="recent-jobs" className="text-base font-semibold text-fg-0">Recent analysis jobs</h2>
          <Link href="/dashboard/jobs" className="text-sm font-medium text-accent-text underline-offset-4 hover:underline">
            View all jobs
          </Link>
        </div>

        {isLoading ? (
          <div className="space-y-2">
            {[1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : error ? (
          <p role="alert" className="rounded-lg border border-err/30 bg-err/10 px-4 py-3 text-sm text-err">
            Failed to load recent jobs. Refresh the page to try again.
          </p>
        ) : jobs.length === 0 ? (
          <div className="rounded-lg border border-line bg-bg-1 px-5 py-6 text-sm text-fg-2">
            No jobs submitted yet.{" "}
            <Link href="/dashboard/new-analysis" className="font-medium text-accent-text underline-offset-4 hover:underline">
              Upload an executable
            </Link>{" "}
            to start your first analysis.
          </div>
        ) : (
          <div className="overflow-x-auto rounded-lg border border-line bg-bg-1">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-line bg-bg-2 text-dense text-fg-2">
                <tr>
                  <th className="px-5 py-3 font-medium">File</th>
                  <th className="hidden px-5 py-3 font-medium sm:table-cell">Job ID</th>
                  <th className="px-5 py-3 font-medium">Status</th>
                  <th className="hidden px-5 py-3 font-medium md:table-cell">Created</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {jobs.slice(0, 5).map((job) => (
                  <tr key={job.id} className="pkb-row">
                    <td className="w-full max-w-0 px-5 py-2" title={job.originalFilename}>
                      <Link
                        href={`/dashboard/jobs/${job.id}`}
                        className="block truncate py-1.5 font-medium text-fg-0 underline decoration-line-strong underline-offset-4 transition-colors duration-(--dur-fast) hover:decoration-fg-muted"
                      >
                        {job.originalFilename}
                      </Link>
                    </td>
                    <td className="hidden whitespace-nowrap px-5 py-3 font-mono text-xs text-fg-muted sm:table-cell">{job.id.slice(0, 8)}</td>
                    <td className="whitespace-nowrap px-5 py-3">
                      <span
                        className={`pkb-badge inline-flex items-center rounded-sm border px-1.5 py-px font-mono text-label uppercase ${statusBadgeClass(
                          job.status
                        )}`}
                      >
                        {job.status}
                      </span>
                    </td>
                    <td className="tabular hidden whitespace-nowrap px-5 py-3 text-dense text-fg-muted md:table-cell">
                      {formatCreated(job.createdAt)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
