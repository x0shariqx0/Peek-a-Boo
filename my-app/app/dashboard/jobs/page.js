import Link from "next/link";

const jobRows = [
  { id: "JOB-1001", file: "sample-a.exe", status: "Queued", createdAt: "2026-03-06 09:15" },
  { id: "JOB-1002", file: "sample-b.exe", status: "Processing", createdAt: "2026-03-06 09:08" },
  { id: "JOB-1003", file: "sample-c.exe", status: "Completed", createdAt: "2026-03-06 08:52" },
];

export default function JobsPage() {
  return (
    <div className="px-8 py-10">
      <div className="mb-8">
        <h2 className="text-3xl font-bold tracking-wide">My Jobs</h2>
        <p className="mt-2 text-sm text-gray-400">
          Track every submitted binary analysis task.
        </p>
      </div>

      <div className="overflow-hidden rounded-lg border border-red-600 bg-gradient-to-b from-black to-zinc-900">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-zinc-800 bg-zinc-950/80 text-gray-300">
            <tr>
              <th className="px-4 py-3">Job ID</th>
              <th className="px-4 py-3">File</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Created At</th>
            </tr>
          </thead>
          <tbody>
            {jobRows.map((job) => (
              <tr key={job.id} className="border-b border-zinc-900 text-gray-200">
                <td className="px-4 py-3">
                  <Link
                    href={`/dashboard/jobs/${job.id}`}
                    className="text-red-300 hover:text-red-200 hover:underline"
                  >
                    {job.id}
                  </Link>
                </td>
                <td className="px-4 py-3">{job.file}</td>
                <td className="px-4 py-3">{job.status}</td>
                <td className="px-4 py-3">{job.createdAt}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
