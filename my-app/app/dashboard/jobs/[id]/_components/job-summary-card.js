export function JobSummaryCard({ job, canDownloadReport, canDownloadBinary }) {
  const statusColor = (status) => {
    if (status === "completed") return "text-green-400";
    if (status === "failed") return "text-red-400";
    if (status === "processing") return "text-yellow-400";
    return "text-gray-300";
  };

  return (
    <div className="grid gap-5 md:grid-cols-2">
      {/* Summary Card */}
      <div className="rounded-lg border border-red-600 bg-gradient-to-b from-black to-zinc-900 p-5">
        <h3 className="text-lg font-semibold">Summary</h3>
        <div className="mt-4 space-y-2 text-sm text-gray-300">
          <p className={statusColor(job.status)}>Status: {job.status}</p>
          <p>Input: {job.originalFilename}</p>
          <p>Submitted: {new Date(job.createdAt).toLocaleString()}</p>
          <p>Last Update: {new Date(job.updatedAt).toLocaleString()}</p>
        </div>
        {job.error && <p className="mt-3 text-sm text-red-400">Error: {job.error}</p>}
      </div>

      {/* Output & Download Card */}
      <div className="rounded-lg border border-red-600 bg-gradient-to-b from-black to-zinc-900 p-5">
        <h3 className="text-lg font-semibold">Output</h3>
        <p className="mt-4 text-sm text-gray-400">
          {job.status === "completed"
            ? "Analysis completed. Download the full JSON report or view details below."
            : "Output becomes available when the job is completed."}
        </p>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          {canDownloadReport ? (
            <a
              href={`/api/jobs/${job.id}/report?download=1`}
              className="inline-block w-full text-center sm:w-auto rounded bg-red-600 px-4 py-2 text-sm font-medium hover:bg-red-700 transition-colors"
            >
              Download Analysis Report
            </a>
          ) : null}

          {canDownloadBinary ? (
            <a
              href={`/api/jobs/${job.id}/download`}
              className="inline-block w-full text-center sm:w-auto rounded border border-zinc-700 bg-zinc-800 px-4 py-2 text-sm text-gray-200 hover:bg-zinc-700 transition-colors"
            >
              Download De-obfuscated Binary
            </a>
          ) : (
            <button
              disabled
              title="No binary output available for this job yet."
              className="w-full sm:w-auto rounded border border-zinc-700 px-4 py-2 text-sm text-gray-500 cursor-not-allowed"
            >
              Download Binary
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

