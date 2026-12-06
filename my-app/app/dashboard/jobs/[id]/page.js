"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { useParams } from "next/navigation";
import useSWR from "swr";
import { fetcher } from "@/lib/api/fetcher";
import { JobDetailsSkeleton } from "@/ui/skeleton";
import { useJobStream } from "@/lib/hooks/use-job-stream";
import { ACTIVE_LIFT_STATES } from "@/lib/lift/progress";
import { JobSummaryCard } from "./_components/job-summary-card";
import dynamic from "next/dynamic";
import { Skeleton } from "@/ui/skeleton";
import { JobTabs, stateBadgeClass } from "./_components/job-tabs";
import { LiftProgress } from "./_components/lift-progress";
import { LiftSummaryStrip } from "./_components/lift-summary-strip";

// Only the Overview tab ships with the page. Every other tab's code loads when
// that tab is first opened (same components, same props); while its chunk
// loads, a block of about the same height holds the space.
const pending = (height) =>
  function TabChunkLoading() {
    return <Skeleton className={`${height} w-full rounded-lg`} />;
  };
const TriageSummary = dynamic(() => import("./_components/triage-summary").then((m) => m.TriageSummary), { loading: pending("h-44") });
const EntropyChart = dynamic(() => import("./_components/entropy-chart").then((m) => m.EntropyChart), { loading: pending("h-72") });
const PeHeadersView = dynamic(() => import("./_components/pe-headers-view").then((m) => m.PeHeadersView), { loading: pending("h-96") });
const CapaCapabilitiesView = dynamic(() => import("./_components/capa-capabilities-view").then((m) => m.CapaCapabilitiesView), { loading: pending("h-96") });
const DieAnalysisView = dynamic(() => import("./_components/die-analysis-view").then((m) => m.DieAnalysisView), { loading: pending("h-64") });
const InterestingStringsView = dynamic(() => import("./_components/interesting-strings-view").then((m) => m.InterestingStringsView), { loading: pending("h-96") });
const LiftWorkspace = dynamic(() => import("./_components/lift-workspace").then((m) => m.LiftWorkspace), { loading: pending("h-[70vh]") });
const HarnessTab = dynamic(() => import("./_components/harness-tab").then((m) => m.HarnessTab), { loading: pending("h-[60vh]") });
const ArtifactsTab = dynamic(() => import("./_components/artifacts-tab").then((m) => m.ArtifactsTab), { loading: pending("h-64") });
const LogsTab = dynamic(() => import("./_components/logs-tab").then((m) => m.LogsTab), { loading: pending("h-[60vh]") });

function LiftStatus({ job }) {
  const lift = job.lift;
  if (!lift?.requested) {
    return <p className="text-sm text-fg-muted">No lift was requested for this job. Start a new analysis with “Lift to LLVM IR” on.</p>;
  }
  if (ACTIVE_LIFT_STATES.has(lift.state)) return <LiftProgress jobId={job.id} lift={lift} />;
  if (lift.state === "rejected") {
    return (
      <div role="alert" className="pkb-reveal rounded-lg border border-warn/40 bg-warn/10 p-4 text-sm text-warn">
        Not lifted: {lift.error?.reason}
      </div>
    );
  }
  if (lift.state === "failed" || lift.state === "cancelled") {
    const timeout = lift.error?.code === "timeout";
    return (
      <div className="space-y-3">
        <div
          role="alert"
          className={`rounded-lg border p-4 text-sm ${
            timeout || lift.state === "cancelled" ? "border-warn/50 bg-warn/10 text-warn" : "border-err/50 bg-err/10 text-err"
          }`}
        >
          <div className="font-semibold">
            {lift.state === "cancelled" ? "Lift cancelled" : timeout ? "Lift stopped at its time limit" : "Lift failed"}
            {lift.error?.code && <span className="ml-2 font-mono text-xs opacity-80">[{lift.error.code}]</span>}
          </div>
          {lift.error?.reason && <p className="mt-1">{lift.error.reason}</p>}
          {timeout && (
            <p className="mt-1 text-xs opacity-80">
              Large binaries can exceed the default limit. An admin can raise <code>timeout_s</code> (up to 1800 s) or use the Fast profile.
            </p>
          )}
        </div>
        {lift.liftReport && <LiftSummaryStrip lift={lift} />}
      </div>
    );
  }
  return <LiftSummaryStrip lift={lift} />;
}

export default function JobDetailsPage() {
  const params = useParams();
  const jobId = useMemo(() => {
    const idValue = params?.id;
    return Array.isArray(idValue) ? idValue[0] : idValue;
  }, [params]);
  const [tab, setTab] = useState("overview");
  // A function picked in the Lift tab ("Call in the harness") opens here.
  const [harnessFn, setHarnessFn] = useState(null);

  // Real-time SSE stream: job_update and lift-progress
  useJobStream({ jobId, showToasts: true });

  const {
    data: jobResponse,
    error: jobError,
    isLoading: isJobLoading,
  } = useSWR(jobId ? `/api/jobs/${jobId}` : null, fetcher, {
    refreshInterval: (latest) => {
      const currentJob = latest?.job || latest?.data?.job;
      const triageActive = currentJob?.status === "queued" || currentJob?.status === "processing";
      const liftActive = ACTIVE_LIFT_STATES.has(currentJob?.lift?.state);
      return triageActive || liftActive ? 3000 : 0;
    },
    revalidateOnFocus: true,
  });

  const job = jobResponse?.job || jobResponse?.data?.job || null;
  const shouldFetchReport = Boolean(job?.status === "completed" && job?.hasReport);

  const { data: reportData, isLoading: isReportLoading } = useSWR(
    shouldFetchReport ? `/api/jobs/${jobId}/report` : null,
    fetcher,
    { revalidateOnFocus: false, dedupingInterval: 60000 }
  );

  const canDownloadBinary = Boolean(job?.status === "completed" && job?.hasOutput);
  const canDownloadReport = Boolean(job?.status === "completed" && job?.hasReport);
  const analysis = reportData?.stages?.initial_analysis;
  const lift = job?.lift;

  const tabs = [
    { id: "overview", label: "Overview" },
    { id: "triage", label: "Triage", badge: job?.status, badgeClass: stateBadgeClass(job?.status) },
    { id: "lift", label: "Lift", badge: lift?.requested ? lift.state : "off", badgeClass: stateBadgeClass(lift?.requested ? lift.state : null) },
    {
      id: "harness",
      label: "Harness",
      badge: lift?.harness ? lift.harness.crt_profile : undefined,
      badgeClass: "bg-bg-2 text-fg-muted",
    },
    { id: "artifacts", label: "Artifacts", badge: String((lift?.artifacts?.length || 0) + (job?.hasReport ? 1 : 0)) },
    { id: "logs", label: "Logs" },
  ];

  return (
    <div className="px-6 py-6 lg:px-8">
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-mono text-2xl font-semibold [overflow-wrap:anywhere] sm:truncate" title={job?.originalFilename || jobId}>
            {job?.originalFilename || jobId}
          </h1>
          <p className="mt-0.5 font-mono text-xs text-fg-muted">
            <span className="sr-only">Job ID </span>
            {jobId}
          </p>
        </div>
        <Link href="/dashboard/jobs" className="inline-flex min-h-8 items-center text-dense text-fg-muted transition-colors duration-(--dur-fast) hover:text-fg-0">
          ← My Jobs
        </Link>
      </div>

      {isJobLoading ? (
        <JobDetailsSkeleton />
      ) : jobError ? (
        <div className="rounded-lg border border-err/60 bg-err/10 p-5 text-sm text-err">Failed to load job: {jobError.message}</div>
      ) : !job ? (
        <p className="text-sm text-fg-muted">Job not found.</p>
      ) : (
        <>
          <JobTabs tabs={tabs} active={tab} onChange={setTab} />
          <div role="tabpanel" id={`panel-${tab}`} aria-labelledby={`tab-${tab}`} className="pkb-reveal mt-5" key={tab}>
            {tab === "overview" && (
              <div className="space-y-5">
                <JobSummaryCard job={job} canDownloadReport={canDownloadReport} canDownloadBinary={canDownloadBinary} />
                <div>
                  <h2 className="mb-2 text-base font-semibold">Lift</h2>
                  <LiftStatus job={job} />
                  {lift?.state === "completed" && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      <button onClick={() => setTab("lift")} className="pkb-press pkb-blade rounded-md bg-accent px-4 py-1.5 text-sm font-medium text-white hover:bg-accent-press">
                        Open the IR workspace →
                      </button>
                      {lift.harness && (
                        <button onClick={() => setTab("harness")} className="pkb-press rounded-md border border-line-strong bg-bg-2 px-4 py-1.5 text-sm text-fg-0 hover:bg-bg-hover">
                          Build and run the lifted code →
                        </button>
                      )}
                    </div>
                  )}
                </div>
              </div>
            )}

            {tab === "triage" && (
              <div className="space-y-6">
                {(job.status === "queued" || job.status === "processing") && (
                  <p className="text-sm text-fg-muted">Triage is {job.status}…</p>
                )}
                {job.status === "failed" && <p className="text-sm text-err">Triage failed: {job.error}</p>}
                {isReportLoading && <p className="font-mono text-xs uppercase tracking-wider text-fg-muted">Loading the triage report…</p>}
                {reportData && !analysis && (
                  <div className="rounded-lg border border-warn/50 bg-warn/10 p-5 text-sm text-warn">
                    The report has no <code>stages.initial_analysis</code> key. Download the raw JSON from the Artifacts tab.
                  </div>
                )}
                {analysis && (
                  <>
                    <TriageSummary analysis={analysis} />
                    <EntropyChart
                      entropy={analysis.entropy}
                      sections={analysis.pe_headers?.sections || []}
                      fileSize={reportData.meta?.size_bytes}
                    />
                    <PeHeadersView peHeaders={analysis.pe_headers} meta={reportData.meta} filenameFallback={job.originalFilename} entropyThreshold={analysis.entropy?.threshold} />
                    <div className="grid grid-cols-[minmax(0,1fr)] items-start gap-6 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
                      <CapaCapabilitiesView capa={analysis.capa} />
                      <DieAnalysisView die={analysis.die} />
                    </div>
                    <InterestingStringsView strings={analysis.strings} />
                  </>
                )}
              </div>
            )}

            {tab === "lift" && (
              <div className="space-y-4">
                <LiftStatus job={job} />
                {lift?.state === "completed" && (
                  <LiftWorkspace
                    jobId={job.id}
                    lift={lift}
                    onHarness={
                      lift.harness
                        ? (name) => {
                            setHarnessFn(name);
                            setTab("harness");
                          }
                        : null
                    }
                  />
                )}
              </div>
            )}

            {tab === "harness" && <HarnessTab job={job} initialFn={harnessFn} />}
            {tab === "artifacts" && <ArtifactsTab job={job} />}
            {tab === "logs" && <LogsTab job={job} />}
          </div>
        </>
      )}
    </div>
  );
}
