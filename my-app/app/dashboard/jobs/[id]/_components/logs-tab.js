"use client";

import useSWR from "swr";
import { fetcher } from "@/lib/api/fetcher";
import { ExecutionLogsCard } from "./execution-logs-card";

function LogBlock({ lines, start }) {
  return lines.map((l, i) => (
    <div key={start + i} className="flex whitespace-pre">
      <span className="tabular w-14 shrink-0 select-none pr-3 text-right text-fg-faint">{start + i + 1}</span>
      <span>{l}</span>
    </div>
  ));
}

/** The owner's lift.log (first and last 2,000 lines) and the job timeline. */
export function LogsTab({ job }) {
  const hasLog = (job.lift?.artifacts || []).some((a) => a.name === "lift.log");
  const { data, error } = useSWR(hasLog ? `/api/jobs/${job.id}/lift/log` : null, fetcher, { revalidateOnFocus: false });
  const log = data?.log || data?.data?.log;
  return (
    <div className="space-y-4">
      <ExecutionLogsCard job={job} />
      {job.lift?.requested && (
        <div className="pkb-reveal overflow-hidden rounded-lg border border-line bg-bg-1">
          <div className="flex h-8 items-center justify-between border-b border-line bg-bg-2 px-4 text-xs">
            <span className="font-mono font-semibold">lift.log</span>
            {log && <span className="tabular text-fg-muted">{log.totalLines.toLocaleString()} lines</span>}
          </div>
          <div className="code-view pkb-contain max-h-[60vh] overflow-auto bg-bg-0 p-3 text-label leading-[18px]">
            {!hasLog && <p className="text-fg-muted">The log is imported when the lift finishes.</p>}
            {error && <p className="text-err">{error.message}</p>}
            {log && (
              <>
                <LogBlock lines={log.head} start={0} />
                {log.omitted > 0 && (
                  <div className="my-2 border-y border-line py-1 text-center text-fg-muted">
                    … {log.omitted.toLocaleString()} lines omitted (download lift.log for the full file) …
                  </div>
                )}
                <LogBlock lines={log.tail} start={log.totalLines - log.tail.length} />
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
