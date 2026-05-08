"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";

function statusClass(status) {
  if (status === "completed") return "text-green-400";
  if (status === "failed") return "text-red-400";
  if (status === "processing") return "text-yellow-400";
  return "text-gray-300";
}

export default function JobDetailsPage() {
  const params = useParams();
  const jobId = useMemo(() => {
    const idValue = params?.id;
    return Array.isArray(idValue) ? idValue[0] : idValue;
  }, [params]);

  const [job, setJob] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [reportData, setReportData] = useState(null);
  const [isReportLoading, setIsReportLoading] = useState(false);

  useEffect(() => {
    if (!jobId) return;

    let isMounted = true;

    async function loadJob() {
      try {
        const response = await fetch(`/api/jobs/${jobId}`, { cache: "no-store" });
        const data = await response.json();
        if (!response.ok) {
          throw new Error(data?.message || "Failed to load job.");
        }

        if (isMounted) {
          setJob(data.job || null);
          setError("");
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || "Failed to load job.");
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadJob();
    const interval = setInterval(() => {
      if (!job || job.status === "processing" || job.status === "queued") {
        loadJob();
      }
    }, 3000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, [jobId, job?.status]); // Re-bind interval if job status changes to stop polling when complete

  // Fetch report when job is completed
  useEffect(() => {
    let isMounted = true;
    if (job?.status === "completed" && job?.hasReport && !reportData) {
      setIsReportLoading(true);
      fetch(`/api/jobs/${jobId}/report`)
        .then((res) => {
          if (!res.ok) throw new Error("Failed to fetch report data");
          return res.json();
        })
        .then((data) => {
          if (isMounted) {
            setReportData(data);
            setIsReportLoading(false);
          }
        })
        .catch((err) => {
          console.error(err);
          if (isMounted) setIsReportLoading(false);
        });
    }
    return () => { isMounted = false; };
  }, [job?.status, job?.hasReport, jobId, reportData]);

  const canDownloadBinary = job?.status === "completed" && job?.hasOutput;
  const canDownloadReport = job?.status === "completed" && job?.hasReport;

  // Component Helpers
  const renderSecurityPill = (label, enabled) => (
    <span className={`px-2 py-1 text-xs rounded-full border ${enabled ? 'border-green-800 bg-green-950 text-green-400' : 'border-red-800 bg-red-950 text-red-400'}`}>
      {label}: {enabled ? 'YES' : 'NO'}
    </span>
  );

  return (
    <div className="px-8 py-10">
      <div className="mb-8">
        <p className="text-xs uppercase tracking-widest text-gray-500">Job Details</p>
        <h2 className="mt-1 text-3xl font-bold tracking-wide">{jobId}</h2>
      </div>

      {isLoading ? (
        <p className="text-sm text-gray-400">Loading job details...</p>
      ) : error ? (
        <p className="text-sm text-red-400">{error}</p>
      ) : !job ? (
        <p className="text-sm text-gray-400">Job not found.</p>
      ) : (
        <>
          <div className="grid gap-5 md:grid-cols-2">
            <div className="rounded-lg border border-red-600 bg-gradient-to-b from-black to-zinc-900 p-5">
              <h3 className="text-lg font-semibold">Summary</h3>
              <div className="mt-4 space-y-2 text-sm text-gray-300">
                <p className={statusClass(job.status)}>Status: {job.status}</p>
                <p>Input: {job.originalFilename}</p>
                <p>Submitted: {new Date(job.createdAt).toLocaleString()}</p>
                <p>Last Update: {new Date(job.updatedAt).toLocaleString()}</p>
              </div>
              {job.error && <p className="mt-3 text-sm text-red-400">Error: {job.error}</p>}
            </div>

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
                    className="inline-block w-full text-center sm:w-auto rounded bg-red-600 px-4 py-2 text-sm font-medium hover:bg-red-700"
                  >
                    Download Analysis Report
                  </a>
                ) : null}

                {canDownloadBinary ? (
                  <a
                    href={`/api/jobs/${job.id}/download`}
                    className="inline-block w-full text-center sm:w-auto rounded border border-zinc-700 bg-zinc-800 px-4 py-2 text-sm text-gray-200 hover:bg-zinc-700"
                  >
                    Download De-obfuscated Binary
                  </a>
                ) : (
                  <button
                    disabled
                    title="No binary output available for this job yet."
                    className="w-full sm:w-auto rounded border border-zinc-700 px-4 py-2 text-sm text-gray-500"
                  >
                    Download Binary
                  </button>
                )}
              </div>
            </div>
          </div>

          {isReportLoading && <p className="mt-5 text-sm text-gray-400">Loading rich report data...</p>}

          {reportData && (() => {
            const analysis = reportData.stages?.initial_analysis;
            if (!analysis) {
              return (
                <div className="mt-8 rounded-lg border border-yellow-700 bg-yellow-950 p-5">
                  <h3 className="text-lg font-semibold text-yellow-400">Report Structure Unexpected</h3>
                  <p className="mt-2 text-sm text-yellow-300">
                    The analysis report was received but does not contain the expected <code className="bg-yellow-900 px-1 rounded">stages.initial_analysis</code> key.
                    You can still download the raw JSON report above.
                  </p>
                  <details className="mt-3">
                    <summary className="text-xs text-yellow-500 cursor-pointer hover:text-yellow-300">Show raw report keys</summary>
                    <pre className="mt-2 text-xs text-gray-400 overflow-x-auto">{JSON.stringify(Object.keys(reportData), null, 2)}</pre>
                  </details>
                </div>
              );
            }
            return (
            <div className="mt-8 space-y-6">
              <h2 className="text-2xl font-bold border-b border-zinc-800 pb-2">Analysis Results</h2>

              {/* Hashes and Basic Info - Always Visible */}
              {analysis.pe_headers && (
                <div className="grid gap-5 md:grid-cols-2">
                  <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-5">
                    <h3 className="text-md font-semibold text-gray-200 mb-4">File Hashes</h3>
                    <div className="space-y-3 font-mono text-xs text-gray-400 break-all">
                      <div><span className="text-gray-500 block mb-1">MD5</span>{analysis.pe_headers.hashes?.md5}</div>
                      <div><span className="text-gray-500 block mb-1">SHA-1</span>{analysis.pe_headers.hashes?.sha1}</div>
                      <div><span className="text-gray-500 block mb-1">SHA-256</span>{analysis.pe_headers.hashes?.sha256}</div>
                      {analysis.pe_headers.hashes?.imphash && <div><span className="text-gray-500 block mb-1">Imphash</span>{analysis.pe_headers.hashes?.imphash}</div>}
                    </div>
                  </div>
                  
                  {analysis.pe_headers.security && (
                    <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-5">
                      <h3 className="text-md font-semibold text-gray-200 mb-4">Security Features</h3>
                      <div className="flex flex-wrap gap-2">
                        {renderSecurityPill('ASLR', analysis.pe_headers.security.aslr)}
                        {renderSecurityPill('DEP / NX', analysis.pe_headers.security.dep_nx)}
                        {renderSecurityPill('SEH', analysis.pe_headers.security.seh)}
                        {renderSecurityPill('CFG', analysis.pe_headers.security.cfg)}
                        {renderSecurityPill('High Entropy VA', analysis.pe_headers.security.high_entropy_va)}
                        {renderSecurityPill('Force Integrity', analysis.pe_headers.security.force_integrity)}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* CAPA Capabilities (Collapsible) */}
              {analysis.capa && (
                <details className="group rounded-lg border border-zinc-800 bg-zinc-950 [&_summary::-webkit-details-marker]:hidden">
                  <summary className="flex cursor-pointer items-center justify-between p-5 font-semibold text-gray-200 hover:bg-zinc-900 transition-colors">
                    <h3 className="text-lg">CAPA Capabilities</h3>
                    <span className="transition duration-300 group-open:-rotate-180">
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="h-5 w-5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                      </svg>
                    </span>
                  </summary>
                  <div className="border-t border-zinc-800 p-5">
                    {analysis.capa.status === "error" ? (
                      <p className="text-sm text-red-400">CAPA analysis failed: {analysis.capa.message || analysis.capa.stderr}</p>
                    ) : analysis.capa.rules ? (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                        {Object.keys(analysis.capa.rules)
                          .filter(key => analysis.capa.rules[key].meta?.namespace !== "internal") // exclude internal rules if possible
                          .map(rule => (
                          <div key={rule} className="p-3 bg-zinc-900 rounded border border-zinc-800 text-sm">
                            <span className="text-red-400 block font-medium mb-1">{rule}</span>
                            <span className="text-xs text-gray-500">{analysis.capa.rules[rule].meta?.namespace || "general"}</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <pre className="text-xs text-gray-400 overflow-x-auto">{JSON.stringify(analysis.capa, null, 2)}</pre>
                    )}
                  </div>
                </details>
              )}

              {/* Detect It Easy (DIE) (Collapsible) */}
              {analysis.die && (
                <details className="group rounded-lg border border-zinc-800 bg-zinc-950 [&_summary::-webkit-details-marker]:hidden">
                  <summary className="flex cursor-pointer items-center justify-between p-5 font-semibold text-gray-200 hover:bg-zinc-900 transition-colors">
                    <h3 className="text-lg">Detect It Easy (Compiler / Packer)</h3>
                    <span className="transition duration-300 group-open:-rotate-180">
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="h-5 w-5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                      </svg>
                    </span>
                  </summary>
                  <div className="border-t border-zinc-800 p-5 text-sm text-gray-300">
                     {analysis.die.status === "error" ? (
                       <p className="text-red-400">DIE analysis failed: {analysis.die.message || analysis.die.stderr}</p>
                     ) : (() => {
                       let detections = analysis.die.detections || [];
                       let normalizedDetections = [];
                       
                       // Recursively find valid detection objects
                       function extractDetections(obj) {
                         if (!obj) return;
                         if (Array.isArray(obj)) {
                           obj.forEach(extractDetections);
                         } else if (typeof obj === 'object') {
                           const type = obj.type || obj.Type || obj.type_name;
                           const name = obj.name || obj.string || obj.Name || obj.string_name || obj.info;
                           if (type || name) {
                             normalizedDetections.push(obj);
                           } else {
                             // If it doesn't look like a detection itself, search its values
                             Object.values(obj).forEach(extractDetections);
                           }
                         }
                       }
                       
                       extractDetections(detections);
                       
                       if (normalizedDetections.length > 0) {
                         return (
                           <ul className="list-disc list-inside space-y-1">
                             {normalizedDetections.map((det, idx) => {
                               const type = det.type || det.Type || det.type_name;
                               const name = det.name || det.string || det.Name || det.string_name || det.info;
                               const version = det.version || det.Version;
                               
                               return (
                                 <li key={idx}>
                                   <span className="font-semibold text-gray-100">{type || "Unknown"}:</span> {name || "Unknown"} {version && `(v${version})`}
                                 </li>
                               );
                             })}
                           </ul>
                         );
                       } else {
                         return <p className="text-gray-500">No specific compiler or packer detected.</p>;
                       }
                     })()}
                  </div>
                </details>
              )}

              {/* Interesting Strings (Collapsible) */}
              {analysis.strings && analysis.strings.interesting && (
                <details className="group rounded-lg border border-zinc-800 bg-zinc-950 [&_summary::-webkit-details-marker]:hidden">
                  <summary className="flex cursor-pointer items-center justify-between p-5 font-semibold text-gray-200 hover:bg-zinc-900 transition-colors">
                    <h3 className="text-lg">Interesting Strings</h3>
                    <span className="transition duration-300 group-open:-rotate-180">
                      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="h-5 w-5">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
                      </svg>
                    </span>
                  </summary>
                  <div className="border-t border-zinc-800 p-5 space-y-4 text-sm text-gray-300">
                    {Object.entries(analysis.strings.interesting).map(([category, items]) => {
                       if (!items || items.length === 0) return null;
                       return (
                         <div key={category}>
                           <h4 className="font-semibold capitalize text-gray-100 mb-2">{category.replace('_', ' ')} ({items.length})</h4>
                           <div className="bg-black border border-zinc-800 p-3 rounded font-mono text-xs text-gray-400 max-h-40 overflow-y-auto">
                             {items.map((item, idx) => (
                               <div key={idx} className="break-all whitespace-pre-wrap mb-1 pb-1 border-b border-zinc-900 last:border-0 last:pb-0 last:mb-0">{item}</div>
                             ))}
                           </div>
                         </div>
                       );
                    })}
                  </div>
                </details>
              )}

            </div>
            );
          })()}

          <div className="mt-5 rounded-lg border border-red-600 bg-gradient-to-b from-black to-zinc-900 p-5">
            <h3 className="text-lg font-semibold">Execution Logs</h3>
            <div className="mt-3 rounded border border-zinc-800 bg-zinc-950 p-3 font-mono text-xs text-gray-300">
              [{new Date(job.createdAt).toLocaleTimeString()}] Job accepted{"\n"}
              [{new Date(job.updatedAt).toLocaleTimeString()}] Current state: {job.status}
            </div>
          </div>
        </>
      )}

      <div className="mt-6">
        <Link href="/dashboard/jobs" className="text-sm text-red-300 hover:underline">
          Back to My Jobs
        </Link>
      </div>
    </div>
  );
}
