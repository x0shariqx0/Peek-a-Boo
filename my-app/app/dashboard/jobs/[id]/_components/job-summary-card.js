import { stateBadgeClass } from "./job-tabs";

export function JobSummaryCard({ job, canDownloadReport, canDownloadBinary }) {
  // One crimson primary per view (DESIGN.md 90/10): once the lift has finished,
  // "Open the IR workspace" below is the primary, so the report link steps back.
  const reportClass =
    job.lift?.state === "completed"
      ? "border border-line-strong bg-bg-2 text-fg-0 hover:bg-bg-hover"
      : "pkb-blade bg-accent font-medium text-white hover:bg-accent-press";

  return (
    <div className="grid gap-5 md:grid-cols-2">
      {/* Summary Card */}
      <div className="rounded-lg border border-line bg-bg-1 p-5">
        <h2 className="text-base font-semibold">Summary</h2>
        <dl className="mt-3 grid grid-cols-[7rem_minmax(0,1fr)] gap-x-4 gap-y-2 text-dense">
          <dt className="text-fg-muted">Status</dt>
          <dd>
            <span className={`pkb-badge rounded-sm px-1.5 py-px font-mono text-label uppercase ${stateBadgeClass(job.status)}`}>
              {job.status}
            </span>
          </dd>
          <dt className="text-fg-muted">Input</dt>
          <dd className="truncate font-mono text-fg-1" title={job.originalFilename}>{job.originalFilename}</dd>
          <dt className="text-fg-muted">Submitted</dt>
          <dd className="tabular text-fg-1">{new Date(job.createdAt).toLocaleString()}</dd>
          <dt className="text-fg-muted">Last update</dt>
          <dd className="tabular text-fg-1">{new Date(job.updatedAt).toLocaleString()}</dd>
        </dl>
        {job.error && <p role="alert" className="mt-3 break-words text-dense text-err">Error: {job.error}</p>}
      </div>

      {/* Output & Download Card */}
      <div className="rounded-lg border border-line bg-bg-1 p-5">
        <h2 className="text-base font-semibold">Output</h2>
        <p className="mt-3 text-dense text-fg-muted">
          {job.status === "completed"
            ? "Analysis completed. Download the full JSON report or view details below."
            : "Output becomes available when the job is completed."}
        </p>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row">
          {canDownloadReport ? (
            <a
              href={`/api/jobs/${job.id}/report?download=1`}
              className={`pkb-press inline-block w-full rounded-md px-4 py-2 text-center text-sm sm:w-auto ${reportClass}`}
            >
              Download Analysis Report
            </a>
          ) : null}

          {canDownloadBinary ? (
            <a
              href={`/api/jobs/${job.id}/download`}
              className="pkb-press inline-block w-full rounded-md border border-line-strong bg-bg-2 px-4 py-2 text-center text-sm text-fg-0 hover:bg-bg-hover sm:w-auto"
            >
              Download De-obfuscated Binary
            </a>
          ) : (
            <button
              disabled
              title="No binary output available for this job yet."
              className="w-full cursor-not-allowed rounded-md border border-line px-4 py-2 text-sm text-fg-faint sm:w-auto"
            >
              Download Binary
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

