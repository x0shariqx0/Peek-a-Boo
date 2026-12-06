import { redirect } from "next/navigation";
import { getSessionUser } from "@/lib/session/index";
import { readUsers } from "@/lib/users/store";
import { listAllJobs, toPublicJob } from "@/lib/jobs/store";

export const runtime = "nodejs";

function sanitizeUser(user) {
  return {
    id: user.id,
    fullName: user.fullName,
    email: user.email,
    role: user.role || "user",
    createdAt: user.createdAt,
  };
}

export default async function AdminPage() {
  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    redirect("/login");
  }

  if (sessionUser.role !== "admin") {
    redirect("/dashboard");
  }

  const [users, jobs] = await Promise.all([readUsers(), listAllJobs()]);
  const safeUsers = users.map(sanitizeUser);
  const safeJobs = jobs.map((job) => ({ ...toPublicJob(job), userId: job.userId }));

  return (
    <div className="px-6 py-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold">Admin Panel</h1>
        <p className="mt-2 text-sm text-fg-2">
          Review users and job activity across the system.
        </p>
      </div>

      {/* Same spec-sheet strip as the dashboard: cells on a hairline ground. */}
      <dl className="grid grid-cols-3 gap-px overflow-hidden rounded-lg border border-line bg-line">
        <div className="bg-bg-1 px-5 pb-4 pt-3.5">
          <dt className="text-dense font-medium text-fg-muted">Users</dt>
          <dd className="tabular mt-1.5 font-mono text-3xl font-semibold leading-none tracking-tight text-fg-0">{safeUsers.length}</dd>
        </div>
        <div className="bg-bg-1 px-5 pb-4 pt-3.5">
          <dt className="text-dense font-medium text-fg-muted">Jobs</dt>
          <dd className="tabular mt-1.5 font-mono text-3xl font-semibold leading-none tracking-tight text-fg-0">{safeJobs.length}</dd>
        </div>
        <div className="bg-bg-1 px-5 pb-4 pt-3.5">
          <dt className="text-dense font-medium text-fg-muted">Completed</dt>
          <dd className="tabular mt-1.5 font-mono text-3xl font-semibold leading-none tracking-tight text-fg-0">
            {safeJobs.filter((job) => job.status === "completed").length}
          </dd>
        </div>
      </dl>

      <div className="mt-6 grid grid-cols-[minmax(0,1fr)] items-start gap-6 xl:grid-cols-[auto_minmax(0,1fr)]">
        <div className="overflow-hidden rounded-lg border border-line bg-bg-1">
          <div className="border-b border-line px-4 py-3">
            <h2 className="text-base font-semibold">Users</h2>
          </div>
          {safeUsers.length === 0 ? (
            <p className="px-4 py-4 text-sm text-fg-2">No users found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-line bg-bg-2 text-dense text-fg-2">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Name</th>
                    <th className="px-4 py-2.5 font-medium">Email</th>
                    <th className="px-4 py-2.5 font-medium">Role</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line">
                  {safeUsers.map((user) => (
                    <tr key={user.id} className="pkb-row text-fg-0">
                      <td className="whitespace-nowrap px-4 py-2.5">{user.fullName}</td>
                      <td className="whitespace-nowrap px-4 py-2.5 text-fg-1">{user.email}</td>
                      <td className="whitespace-nowrap px-4 py-2.5 font-mono text-label uppercase text-fg-2">{user.role}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="overflow-hidden rounded-lg border border-line bg-bg-1">
          <div className="border-b border-line px-4 py-3">
            <h2 className="text-base font-semibold">Jobs</h2>
          </div>
          {safeJobs.length === 0 ? (
            <p className="px-4 py-4 text-sm text-fg-2">No jobs found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-line bg-bg-2 text-dense text-fg-2">
                  <tr>
                    <th className="px-4 py-2.5 font-medium">Job ID</th>
                    <th className="px-4 py-2.5 font-medium">User</th>
                    <th className="px-4 py-2.5 font-medium">File</th>
                    <th className="px-4 py-2.5 font-medium">Status</th>
                  </tr>
                </thead>
                {/* UUIDs stay on one line, cut to their first block; the full value is in the title. */}
                <tbody className="divide-y divide-line">
                  {safeJobs.slice(0, 25).map((job) => (
                    <tr key={job.id} className="pkb-row text-fg-0">
                      <td className="max-w-[11ch] truncate px-4 py-2.5 font-mono text-dense text-fg-1" title={job.id}>{job.id}</td>
                      <td className="max-w-[11ch] truncate px-4 py-2.5 font-mono text-dense text-fg-muted" title={job.userId}>{job.userId}</td>
                      <td className="max-w-[18rem] truncate px-4 py-2.5" title={job.originalFilename}>{job.originalFilename}</td>
                      <td className="whitespace-nowrap px-4 py-2.5 font-mono text-label uppercase text-fg-2">{job.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
          {safeJobs.length > 25 && (
            <p className="px-4 py-3 text-xs text-fg-muted">
              Showing latest 25 jobs.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}


