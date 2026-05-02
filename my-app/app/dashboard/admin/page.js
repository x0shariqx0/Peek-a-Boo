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
    <div className="px-8 py-10">
      <div className="mb-8">
        <p className="text-xs uppercase tracking-widest text-gray-500">Admin</p>
        <h2 className="mt-1 text-3xl font-bold tracking-wide">Admin Panel</h2>
        <p className="mt-2 text-sm text-gray-400">
          Review users and job activity across the system.
        </p>
      </div>

      <div className="grid gap-5 lg:grid-cols-3">
        <div className="rounded-lg border border-red-600 bg-gradient-to-b from-black to-zinc-900 p-5">
          <p className="text-xs uppercase tracking-widest text-gray-500">Users</p>
          <p className="mt-2 text-3xl font-semibold text-gray-100">{safeUsers.length}</p>
        </div>
        <div className="rounded-lg border border-red-600 bg-gradient-to-b from-black to-zinc-900 p-5">
          <p className="text-xs uppercase tracking-widest text-gray-500">Jobs</p>
          <p className="mt-2 text-3xl font-semibold text-gray-100">{safeJobs.length}</p>
        </div>
        <div className="rounded-lg border border-red-600 bg-gradient-to-b from-black to-zinc-900 p-5">
          <p className="text-xs uppercase tracking-widest text-gray-500">Completed</p>
          <p className="mt-2 text-3xl font-semibold text-gray-100">
            {safeJobs.filter((job) => job.status === "completed").length}
          </p>
        </div>
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-2">
        <div className="overflow-hidden rounded-lg border border-red-600 bg-gradient-to-b from-black to-zinc-900">
          <div className="border-b border-zinc-800 px-4 py-3">
            <h3 className="text-lg font-semibold">Users</h3>
          </div>
          {safeUsers.length === 0 ? (
            <p className="px-4 py-4 text-sm text-gray-400">No users found.</p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-800 bg-zinc-950/80 text-gray-300">
                <tr>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Email</th>
                  <th className="px-4 py-3">Role</th>
                </tr>
              </thead>
              <tbody>
                {safeUsers.map((user) => (
                  <tr key={user.id} className="border-b border-zinc-900 text-gray-200">
                    <td className="px-4 py-3">{user.fullName}</td>
                    <td className="px-4 py-3">{user.email}</td>
                    <td className="px-4 py-3">{user.role}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="overflow-hidden rounded-lg border border-red-600 bg-gradient-to-b from-black to-zinc-900">
          <div className="border-b border-zinc-800 px-4 py-3">
            <h3 className="text-lg font-semibold">Jobs</h3>
          </div>
          {safeJobs.length === 0 ? (
            <p className="px-4 py-4 text-sm text-gray-400">No jobs found.</p>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="border-b border-zinc-800 bg-zinc-950/80 text-gray-300">
                <tr>
                  <th className="px-4 py-3">Job ID</th>
                  <th className="px-4 py-3">User</th>
                  <th className="px-4 py-3">File</th>
                  <th className="px-4 py-3">Status</th>
                </tr>
              </thead>
              <tbody>
                {safeJobs.slice(0, 25).map((job) => (
                  <tr key={job.id} className="border-b border-zinc-900 text-gray-200">
                    <td className="px-4 py-3">{job.id}</td>
                    <td className="px-4 py-3">{job.userId}</td>
                    <td className="px-4 py-3">{job.originalFilename}</td>
                    <td className="px-4 py-3">{job.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
          {safeJobs.length > 25 && (
            <p className="px-4 py-3 text-xs text-gray-500">
              Showing latest 25 jobs.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}


