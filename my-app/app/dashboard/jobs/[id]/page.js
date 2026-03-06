import Link from "next/link";

export default async function JobDetailsPage({ params }) {
  const resolvedParams = await params;
  const jobId = resolvedParams.id;

  return (
    <div className="px-8 py-10">
      <div className="mb-8">
        <p className="text-xs uppercase tracking-widest text-gray-500">Job Details</p>
        <h2 className="mt-1 text-3xl font-bold tracking-wide">{jobId}</h2>
        <p className="mt-2 text-sm text-gray-400">
          Detailed metadata, logs, and output download for this job.
        </p>
      </div>

      <div className="grid gap-5 md:grid-cols-2">
        <div className="rounded-lg border border-red-600 bg-gradient-to-b from-black to-zinc-900 p-5">
          <h3 className="text-lg font-semibold">Summary</h3>
          <div className="mt-4 space-y-2 text-sm text-gray-300">
            <p>Status: Processing</p>
            <p>Input: sample-b.exe</p>
            <p>Architecture: x64</p>
            <p>Submitted: 2026-03-06 09:08</p>
          </div>
        </div>

        <div className="rounded-lg border border-red-600 bg-gradient-to-b from-black to-zinc-900 p-5">
          <h3 className="text-lg font-semibold">Output</h3>
          <p className="mt-4 text-sm text-gray-400">
            Download becomes active when the job is completed.
          </p>
          <button
            disabled
            className="mt-4 rounded border border-zinc-700 px-4 py-2 text-sm text-gray-500"
          >
            Download De-obfuscated Binary
          </button>
        </div>
      </div>

      <div className="mt-5 rounded-lg border border-red-600 bg-gradient-to-b from-black to-zinc-900 p-5">
        <h3 className="text-lg font-semibold">Execution Logs</h3>
        <div className="mt-3 rounded border border-zinc-800 bg-zinc-950 p-3 font-mono text-xs text-gray-300">
          [09:08:32] Job accepted{`\n`}
          [09:08:34] File validation completed{`\n`}
          [09:08:36] De-obfuscation pipeline started
        </div>
      </div>

      <div className="mt-6">
        <Link href="/dashboard/jobs" className="text-sm text-red-300 hover:underline">
          Back to My Jobs
        </Link>
      </div>
    </div>
  );
}
