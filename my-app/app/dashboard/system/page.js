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
    <div className="px-8 py-10">
      <div className="mb-8">
        <p className="text-xs uppercase tracking-widest text-gray-500">System</p>
        <h2 className="mt-1 text-3xl font-bold tracking-wide">System Health & Logs</h2>
        <p className="mt-2 text-sm text-gray-400">
          Operational overview for administrators.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-lg border border-red-600 bg-gradient-to-b from-black to-zinc-900 p-5">
          <p className="text-xs uppercase tracking-widest text-gray-500">Users</p>
          <p className="mt-2 text-3xl font-semibold text-gray-100">{users.length}</p>
        </div>
        <div className="rounded-lg border border-red-600 bg-gradient-to-b from-black to-zinc-900 p-5">
          <p className="text-xs uppercase tracking-widest text-gray-500">Total Jobs</p>
          <p className="mt-2 text-3xl font-semibold text-gray-100">{jobStats.total}</p>
        </div>
        <div className="rounded-lg border border-red-600 bg-gradient-to-b from-black to-zinc-900 p-5">
          <p className="text-xs uppercase tracking-widest text-gray-500">Processing</p>
          <p className="mt-2 text-3xl font-semibold text-gray-100">
            {jobStats.processing}
          </p>
        </div>
        <div className="rounded-lg border border-red-600 bg-gradient-to-b from-black to-zinc-900 p-5">
          <p className="text-xs uppercase tracking-widest text-gray-500">Failed</p>
          <p className="mt-2 text-3xl font-semibold text-gray-100">{jobStats.failed}</p>
        </div>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        <div className="rounded-lg border border-red-600 bg-gradient-to-b from-black to-zinc-900 p-5">
          <h3 className="text-lg font-semibold">Service Status</h3>
          <ul className="mt-4 space-y-2 text-sm text-gray-300">
            <li>Web UI: Running</li>
            <li>API: Running</li>
            <li>Worker: Prototype (job state simulation)</li>
            <li>Database: MongoDB (planned) / Local storage (current)</li>
          </ul>
        </div>

        <div className="rounded-lg border border-red-600 bg-gradient-to-b from-black to-zinc-900 p-5">
          <h3 className="text-lg font-semibold">Recent Activity</h3>
          {jobs.length === 0 ? (
            <p className="mt-4 text-sm text-gray-400">No jobs submitted yet.</p>
          ) : (
            <div className="mt-4 rounded border border-zinc-800 bg-zinc-950 p-3 font-mono text-xs text-gray-300">
              {jobs.slice(0, 8).map((job) => (
                <div key={job.id}>
                  [{new Date(job.updatedAt).toLocaleTimeString()}] {job.id} {"->"}{" "}
                  {job.status}
                </div>
              ))}
            </div>
          )}
          <p className="mt-3 text-xs text-gray-500">
            Note: Detailed audit log storage is not implemented in this prototype.
          </p>
        </div>
      </div>
    </div>
  );
}

