"use client";

import Link from "next/link";
import { useMemo } from "react";
import { useParams } from "next/navigation";
import useSWR from "swr";
import { fetcher } from "@/lib/api/fetcher";
import { JobDetailsSkeleton } from "@/ui/skeleton";
import { useJobStream } from "@/lib/hooks/use-job-stream";
import { JobSummaryCard } from "./_components/job-summary-card";
import { PeHeadersView } from "./_components/pe-headers-view";
import { CapaCapabilitiesView } from "./_components/capa-capabilities-view";
import { DieAnalysisView } from "./_components/die-analysis-view";
import { InterestingStringsView } from "./_components/interesting-strings-view";
import { ExecutionLogsCard } from "./_components/execution-logs-card";

export default function JobDetailsPage() {
  const params = useParams();
  const jobId = useMemo(() => {
    const idValue = params?.id;
    return Array.isArray(idValue) ? idValue[0] : idValue;
  }, [params]);

  // Real-time SSE stream listener for instant state changes
  useJobStream({ jobId, showToasts: true });

  // SWR Hook for Job metadata: polls only while job is active
  const {
    data: jobResponse,
    error: jobError,
    isLoading: isJobLoading,
  } = useSWR(jobId ? `/api/jobs/${jobId}` : null, fetcher, {
    refreshInterval: (latest) => {
      const currentJob = latest?.job || latest?.data?.job;
      const status = currentJob?.status;
      return status === "queued" || status === "processing" ? 3000 : 0;
    },
    revalidateOnFocus: true,
  });

    const job = jobResponse?.job || jobResponse?.data?.job || null;
    const shouldFetchReport = Boolean(job?.status === "completed" && job?.hasReport);

    // SWR Hook for rich analysis report
    const {
      data: reportData,
      isLoading: isReportLoading,
    } = useSWR(shouldFetchReport ? `/api/jobs/${jobId}/report` : null, fetcher, {
      revalidateOnFocus: false,
      dedupingInterval: 60000,
    });

  const canDownloadBinary = Boolean(job?.status === "completed" && job?.hasOutput);
  const canDownloadReport = Boolean(job?.status === "completed" && job?.hasReport);
  const analysis = reportData?.stages?.initial_analysis;

  return (
    <div className="px-8 py-10">
      <div className="mb-8">
        <p className="text-xs uppercase tracking-widest text-gray-500 font-mono">Job Details</p>
        <h2 className="mt-1 text-3xl font-bold tracking-wide font-mono text-zinc-100">{jobId}</h2>
      </div>

      {isJobLoading ? (
        <JobDetailsSkeleton />
      ) : jobError ? (
        <div className="rounded-lg border border-red-800 bg-red-950/40 p-5 text-sm text-red-300">
          Failed to load job: {jobError.message}
        </div>
      ) : !job ? (
        <p className="text-sm text-gray-400">Job not found.</p>
      ) : (
        <>
          <JobSummaryCard
            job={job}
            canDownloadReport={canDownloadReport}
            canDownloadBinary={canDownloadBinary}
          />

          {isReportLoading && (
            <div className="mt-8 space-y-3">
              <p className="text-xs font-mono uppercase text-zinc-400 tracking-wider">
                Decrypting and parsing binary analysis report...
              </p>
              <div className="h-1.5 w-full bg-zinc-900 rounded-full overflow-hidden">
                <div className="h-full bg-red-600 animate-pulse w-3/4 rounded-full" />
              </div>
            </div>
          )}

          {reportData && !analysis && (
            <div className="mt-8 rounded-lg border border-yellow-700 bg-yellow-950 p-5">
              <h3 className="text-lg font-semibold text-yellow-400">
                Report Structure Unexpected
              </h3>
              <p className="mt-2 text-sm text-yellow-300">
                The analysis report was received but does not contain the expected{" "}
                <code className="bg-yellow-900 px-1 rounded">
                  stages.initial_analysis
                </code>{" "}
                key. You can still download the raw JSON report above.
              </p>
            </div>
          )}

          {analysis && (
            <div className="mt-8 space-y-6">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-800 pb-4">
                <h2 className="text-2xl font-bold">Analysis Results</h2>
                <div className="flex items-center gap-2 text-xs font-medium px-3 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400">
                  <div className="h-1.5 w-1.5 rounded-full bg-blue-500 animate-pulse"></div>
                  PE32 Binary Analysis
                </div>
              </div>

              {/* Modular Specialized Viewers */}
              <PeHeadersView
                peHeaders={analysis.pe_headers}
                meta={reportData.meta}
                filenameFallback={job.originalFilename}
              />

              <CapaCapabilitiesView capa={analysis.capa} />

              <DieAnalysisView die={analysis.die} />

              <InterestingStringsView strings={analysis.strings} />
            </div>
          )}

          <ExecutionLogsCard job={job} />
        </>
      )}

          <div className="mt-8">
            <Link href="/dashboard/jobs" className="text-sm text-red-400 hover:underline inline-flex items-center gap-1.5">
              ← Back to My Jobs
            </Link>
          </div>
      </div>
      );
}
