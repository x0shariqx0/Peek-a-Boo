import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/session/index";
import { readUsers } from "@/lib/users/store";
import { listAllJobs } from "@/lib/jobs/store";

export const runtime = "nodejs";

function buildJobStats(jobs) {
  return jobs.reduce(
    (acc, job) => {
      acc.total += 1;
      acc[job.status] = (acc[job.status] || 0) + 1;
      return acc;
    },
    { total: 0, queued: 0, processing: 0, completed: 0, failed: 0 }
  );
}

export default async function SystemHealthPage() {
  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    redirect("/login");
  }

  if (sessionUser.role !== "admin") {
    redirect("/dashboard");
  }

  const [users, jobs] = await Promise.all([readUsers(), listAllJobs()]);
  const jobStats = buildJobStats(jobs);

  return (
    <div className="px-6 py-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold">System Health & Logs</h1>
        <p className="mt-2 text-sm text-fg-2">
          Operational overview for administrators.
        </p>
      </div>

      {/* Same spec-sheet strip as the dashboard and admin panel. */}
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-lg border border-line bg-line xl:grid-cols-4">
        <div className="bg-bg-1 px-5 pb-4 pt-3.5">
          <dt className="text-dense font-medium text-fg-muted">Users</dt>
          <dd className="tabular mt-1.5 font-mono text-3xl font-semibold leading-none tracking-tight text-fg-0">{users.length}</dd>
        </div>
        <div className="bg-bg-1 px-5 pb-4 pt-3.5">
          <dt className="text-dense font-medium text-fg-muted">Total Jobs</dt>
          <dd className="tabular mt-1.5 font-mono text-3xl font-semibold leading-none tracking-tight text-fg-0">{jobStats.total}</dd>
        </div>
        <div className="bg-bg-1 px-5 pb-4 pt-3.5">
          <dt className="text-dense font-medium text-fg-muted">Processing</dt>
          <dd className="tabular mt-1.5 font-mono text-3xl font-semibold leading-none tracking-tight text-fg-0">
            {jobStats.processing}
          </dd>
        </div>
        <div className="bg-bg-1 px-5 pb-4 pt-3.5">
          <dt className="text-dense font-medium text-fg-muted">Failed</dt>
          <dd className="tabular mt-1.5 font-mono text-3xl font-semibold leading-none tracking-tight text-fg-0">{jobStats.failed}</dd>
        </div>
      </dl>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="rounded-lg border border-line bg-bg-1 p-5">
          <h2 className="text-base font-semibold">Service Status</h2>
          <ul className="mt-4 space-y-2 text-sm text-fg-1">
            <li>Web UI: Running</li>
            <li>API: Running</li>
            <li>Worker: Prototype (job state simulation)</li>
            <li>Database: MongoDB primary store</li>
          </ul>
        </div>

        <div className="rounded-lg border border-line bg-bg-1 p-5">
          <h2 className="text-base font-semibold">Recent Activity</h2>
          {jobs.length === 0 ? (
            <p className="mt-4 text-sm text-fg-2">No jobs submitted yet.</p>
          ) : (
            <div className="mt-4 border-t border-line pt-3 font-mono text-xs text-fg-1">
              {jobs.slice(0, 8).map((job) => (
                <div key={job.id}>
                  [{new Date(job.updatedAt).toLocaleTimeString()}] {job.id} {"->"}{" "}
                  {job.status}
                </div>
              ))}
            </div>
          )}
          <p className="mt-3 text-xs text-fg-muted">
            Note: Detailed audit log storage is not implemented in this prototype.
          </p>
        </div>
      </div>
    </div>
  );
}

