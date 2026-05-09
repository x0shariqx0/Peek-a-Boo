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
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-zinc-800 pb-4">
                <h2 className="text-2xl font-bold">Analysis Results</h2>
                <div className="flex items-center gap-2 text-xs font-medium px-3 py-1.5 rounded-full bg-blue-500/10 border border-blue-500/20 text-blue-400">
                  <div className="h-1.5 w-1.5 rounded-full bg-blue-500 animate-pulse"></div>
                  PE32 Binary Analysis
                </div>
              </div>

              {/* File Summary Metadata Card */}
              <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-6 shadow-xl">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-zinc-900 border border-zinc-800">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="h-6 w-6 text-zinc-400">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
                        </svg>
                      </div>
                      <div>
                        <div className="text-xs font-medium text-zinc-500 uppercase tracking-wider">Original Filename</div>
                        <div className="text-sm font-semibold text-zinc-200 truncate max-w-[200px]">{reportData.meta?.filename || job.originalFilename}</div>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-zinc-900 border border-zinc-800">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="h-6 w-6 text-zinc-400">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 7.5h-.75A2.25 2.25 0 004.5 9.75v7.5a2.25 2.25 0 002.25 2.25h7.5a2.25 2.25 0 002.25-2.25v-7.5a2.25 2.25 0 00-2.25-2.25h-.75m0-3l-3-3m0 0l-3 3m3-3v11.25m6-2.25h.75a2.25 2.25 0 012.25 2.25v7.5a2.25 2.25 0 01-2.25 2.25h-7.5a2.25 2.25 0 01-2.25-2.25v-.75" />
                        </svg>
                      </div>
                      <div>
                        <div className="text-xs font-medium text-zinc-500 uppercase tracking-wider">File Size</div>
                        <div className="text-sm font-semibold text-zinc-200">
                          {reportData.meta?.size_bytes 
                            ? (reportData.meta.size_bytes > 1024 * 1024 
                                ? `${(reportData.meta.size_bytes / (1024 * 1024)).toFixed(2)} MB` 
                                : `${(reportData.meta.size_bytes / 1024).toFixed(2)} KB`)
                            : "N/A"}
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-zinc-900 border border-zinc-800">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="h-6 w-6 text-zinc-400">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                        </svg>
                      </div>
                      <div>
                        <div className="text-xs font-medium text-zinc-500 uppercase tracking-wider">Compile Time (UTC)</div>
                        <div className="text-sm font-semibold text-zinc-200">
                          {analysis.pe_headers?.file_header?.time_date_stamp_utc 
                            ? new Date(analysis.pe_headers.file_header.time_date_stamp_utc).toLocaleString()
                            : "N/A"}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Hashes and Basic Info - Always Visible */}
              {analysis.pe_headers && (
                <div className="space-y-6">
                  {/* Row 1: Hashes & Security Overview */}
                  <div className="grid gap-5 md:grid-cols-2">
                    <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-5">
                      <h3 className="text-md font-semibold text-gray-200 mb-4 flex items-center gap-2">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="h-4 w-4 text-zinc-500">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5.25 8.25h15m-16.5 7.5h15m-1.8-13.5l-3.9 19.5m-2.1-19.5l-3.9 19.5" />
                        </svg>
                        File Hashes
                      </h3>
                      <div className="space-y-3 font-mono text-[10px] text-gray-400 break-all">
                        <div className="flex justify-between border-b border-zinc-900 pb-1">
                          <span className="text-zinc-600">MD5</span>
                          <span>{analysis.pe_headers.hashes?.md5}</span>
                        </div>
                        <div className="flex justify-between border-b border-zinc-900 pb-1">
                          <span className="text-zinc-600">SHA-1</span>
                          <span>{analysis.pe_headers.hashes?.sha1}</span>
                        </div>
                        <div className="flex justify-between border-b border-zinc-900 pb-1">
                          <span className="text-zinc-600">SHA-256</span>
                          <span className="text-zinc-300">{analysis.pe_headers.hashes?.sha256}</span>
                        </div>
                      </div>
                    </div>
                    
                    <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-5">
                      <h3 className="text-md font-semibold text-gray-200 mb-4 flex items-center gap-2">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="h-4 w-4 text-green-500">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6.119c0 3.559.751 6.923 2.096 9.947a18.814 18.814 0 005.304 7.657c.331.282.742.427 1.165.427.423 0 .834-.145 1.165-.427a18.816 18.816 0 005.303-7.657c1.345-3.024 2.096-6.388 2.096-9.947a11.959 11.959 0 01-7.652-3.396z" />
                        </svg>
                        Security Features
                      </h3>
                      {analysis.pe_headers.security ? (
                        <div className="flex flex-wrap gap-2">
                          {renderSecurityPill('ASLR', analysis.pe_headers.security.aslr)}
                          {renderSecurityPill('DEP / NX', analysis.pe_headers.security.dep_nx)}
                          {renderSecurityPill('SEH', analysis.pe_headers.security.seh)}
                          {renderSecurityPill('CFG', analysis.pe_headers.security.cfg)}
                          {renderSecurityPill('High Entropy VA', analysis.pe_headers.security.high_entropy_va)}
                        </div>
                      ) : (
                        <p className="text-xs text-zinc-600 italic">No security data available</p>
                      )}
                    </div>
                  </div>

                  {/* Row 2: Architecture Details */}
                  <div className="rounded-lg border border-zinc-800 bg-zinc-950 p-5">
                    <h3 className="text-md font-semibold text-gray-200 mb-4">PE Architecture</h3>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 text-xs">
                      <div>
                        <div className="text-zinc-500 mb-1">Machine</div>
                        <div className="font-medium text-zinc-300">{analysis.pe_headers.file_header?.machine_name || "Unknown"}</div>
                      </div>
                      <div>
                        <div className="text-zinc-500 mb-1">Subsystem</div>
                        <div className="font-medium text-zinc-300">{analysis.pe_headers.optional_header?.subsystem_name || "Unknown"}</div>
                      </div>
                      <div>
                        <div className="text-zinc-500 mb-1">Entry Point</div>
                        <div className="font-mono font-medium text-blue-400">{analysis.pe_headers.optional_header?.address_of_entry_point || "0x0"}</div>
                      </div>
                      <div>
                        <div className="text-zinc-500 mb-1">Linker Version</div>
                        <div className="font-medium text-zinc-300">{analysis.pe_headers.optional_header?.linker_version || "N/A"}</div>
                      </div>
                    </div>
                  </div>

                  {/* Row 3: Sections Table */}
                  {analysis.pe_headers.sections && (
                    <div className="rounded-lg border border-zinc-800 bg-zinc-950 overflow-hidden">
                      <div className="bg-zinc-900/50 px-5 py-3 border-b border-zinc-800">
                        <h3 className="text-md font-semibold text-gray-200">PE Sections</h3>
                      </div>
                      <div className="overflow-x-auto">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-zinc-950 text-zinc-500 uppercase tracking-wider font-bold border-b border-zinc-800">
                            <tr>
                              <th className="px-5 py-3">Name</th>
                              <th className="px-5 py-3">Virtual Address</th>
                              <th className="px-5 py-3">Virtual Size</th>
                              <th className="px-5 py-3">Raw Size</th>
                              <th className="px-5 py-3">Entropy</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-zinc-900">
                            {analysis.pe_headers.sections.map((sec, idx) => (
                              <tr key={idx} className="hover:bg-zinc-900/30 transition-colors">
                                <td className="px-5 py-3 font-bold text-zinc-300">{sec.name}</td>
                                <td className="px-5 py-3 font-mono text-zinc-500">{sec.virtual_address}</td>
                                <td className="px-5 py-3 text-zinc-400">{(sec.virtual_size / 1024).toFixed(2)} KB</td>
                                <td className="px-5 py-3 text-zinc-400">{(sec.raw_size / 1024).toFixed(2)} KB</td>
                                <td className="px-5 py-3">
                                  <div className="flex items-center gap-2">
                                    <div className="w-16 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                                      <div 
                                        className={`h-full ${sec.entropy > 7 ? 'bg-red-500' : sec.entropy > 6 ? 'bg-yellow-500' : 'bg-green-500'}`} 
                                        style={{ width: `${(sec.entropy / 8) * 100}%` }}
                                      ></div>
                                    </div>
                                    <span className={sec.entropy > 7 ? 'text-red-400 font-bold' : 'text-zinc-400'}>{sec.entropy.toFixed(3)}</span>
                                  </div>
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* CAPA Capabilities (Collapsible) */}
              {analysis.capa && (
                <details className="group/tray rounded-lg border border-zinc-800 bg-zinc-950 [&_summary::-webkit-details-marker]:hidden">
                  <summary className="flex cursor-pointer items-center justify-between p-5 font-semibold text-gray-200 hover:bg-zinc-900 transition-colors">
                    <h3 className="text-lg">CAPA Capabilities</h3>
                    <div className="flex h-6 w-6 items-center justify-center rounded border border-zinc-700 bg-zinc-800 text-lg font-mono leading-none transition-colors group-open/tray:after:content-['-'] after:content-['+'] text-zinc-400 group-open/tray:text-red-500"></div>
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
                <details className="group/tray rounded-lg border border-zinc-800 bg-zinc-950 [&_summary::-webkit-details-marker]:hidden" open>
                  <summary className="flex cursor-pointer items-center justify-between p-5 font-semibold text-gray-200 hover:bg-zinc-900 transition-colors">
                    <h3 className="text-lg flex items-center gap-2">
                      <div className="flex items-center justify-center rounded bg-blue-600/20 p-1.5">
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" className="h-4 w-4 text-blue-500">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
                        </svg>
                      </div>
                      Detect It Easy
                    </h3>
                    <div className="flex h-6 w-6 items-center justify-center rounded border border-zinc-700 bg-zinc-800 text-lg font-mono leading-none transition-colors group-open/tray:after:content-['-'] after:content-['+'] text-zinc-400 group-open/tray:text-red-500"></div>
                  </summary>
                  <div className="border-t border-zinc-800 p-5 text-sm text-gray-300 bg-zinc-950/50">
                     {analysis.die.status === "error" ? (
                       <p className="text-red-400">DIE analysis failed: {analysis.die.message || analysis.die.stderr}</p>
                     ) : (() => {
                       let detections = analysis.die.detections || [];
                       let normalizedDetections = [];
                       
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
                             Object.values(obj).forEach(extractDetections);
                           }
                         }
                       }
                       
                       extractDetections(detections);
                       
                       if (normalizedDetections.length > 0) {
                         return (
                           <div className="space-y-3">
                             {normalizedDetections.map((det, idx) => {
                               const type = det.type || det.Type || det.type_name || "Unknown";
                               const name = det.name || det.Name || "Unknown";
                               const description = det.string || "No description available";
                               const version = det.version || det.Version;
                               const info = det.info || det.Info;

                               return (
                                  <details key={idx} className="group/item overflow-hidden rounded-lg border border-zinc-800/50 bg-zinc-900/30" open>
                                    <summary className="grid grid-cols-12 items-center cursor-pointer list-none border-b border-zinc-800/50 bg-zinc-900/60 px-4 py-2.5 hover:bg-zinc-800/40 transition-colors [&::-webkit-details-marker]:hidden">
                                      <div className="col-span-3 flex items-center gap-3 text-[10px] font-bold uppercase tracking-widest text-zinc-500">
                                        <div className="flex h-4 w-4 items-center justify-center rounded border border-zinc-700 bg-zinc-800 text-[14px] leading-none group-open/item:after:content-['-'] after:content-['+'] font-mono"></div>
                                        {type}
                                      </div>
                                      <div className="col-span-9 flex items-center gap-2 font-semibold text-blue-400">
                                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2.5" stroke="currentColor" className="h-3 w-3">
                                          <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
                                        </svg>
                                        {name}
                                      </div>
                                    </summary>

                                    <div className="p-4 text-xs space-y-3 bg-black/10">
                                      <div className="grid grid-cols-12 gap-4">
                                        <div className="col-span-3 text-zinc-500 font-medium pl-7">Description</div>
                                        <div className="col-span-9 text-zinc-300 flex items-start gap-2">
                                          <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" className="h-3 w-3 text-blue-500/60 mt-0.5 shrink-0">
                                            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
                                          </svg>
                                          <span className="break-all">{description}</span>
                                        </div>
                                      </div>

                                      {info && (
                                        <div className="grid grid-cols-12 gap-4 border-t border-zinc-800/30 pt-2">
                                          <div className="col-span-3 text-zinc-500 font-medium pl-7">Info</div>
                                          <div className="col-span-9 text-zinc-400 italic">{info}</div>
                                        </div>
                                      )}

                                      {version && (
                                        <div className="grid grid-cols-12 gap-4 border-t border-zinc-800/30 pt-2">
                                          <div className="col-span-3 text-zinc-500 font-medium pl-7">Version</div>
                                          <div className="col-span-9 font-mono text-zinc-400 bg-zinc-800/30 px-2 py-0.5 rounded w-fit">{version}</div>
                                        </div>
                                      )}
                                   </div>
                                 </details>
                               );
                             })}
                           </div>
                         );
                       } else {
                         return <p className="text-gray-500 italic">No specific compiler or packer detected.</p>;
                       }
                     })()}
                  </div>
                </details>
              )}

              {/* Interesting Strings (Collapsible) */}
              {analysis.strings && analysis.strings.interesting && (
                <details className="group/tray rounded-lg border border-zinc-800 bg-zinc-950 [&_summary::-webkit-details-marker]:hidden">
                  <summary className="flex cursor-pointer items-center justify-between p-5 font-semibold text-gray-200 hover:bg-zinc-900 transition-colors">
                    <h3 className="text-lg">Interesting Strings</h3>
                    <div className="flex h-6 w-6 items-center justify-center rounded border border-zinc-700 bg-zinc-800 text-lg font-mono leading-none transition-colors group-open/tray:after:content-['-'] after:content-['+'] text-zinc-400 group-open/tray:text-red-500"></div>
                  </summary>
                  <div className="border-t border-zinc-800 p-5 bg-zinc-950/30">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {Object.entries(analysis.strings.interesting).map(([category, items]) => {
                        if (!items || items.length === 0) return null;
                        
                        // Icon mapping for categories
                        const iconMap = {
                          urls: <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="h-4 w-4"><path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9s2.015-9 4.5-9m0 18c-5.982 0-10.5-1.582-10.5-3.5M12 3c5.982 0 10.5 1.582 10.5 3.5M12 3C6.018 3 1.5 4.582 1.5 6.5" /></svg>,
                          ips: <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="h-4 w-4"><path strokeLinecap="round" strokeLinejoin="round" d="M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.129-1.125V3.375c0-.621-.508-1.125-1.129-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5m17.25 4.5H3.375m17.25 0V14.25m-17.25 0v1.5" /></svg>,
                          file_paths: <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="h-4 w-4"><path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12.75V12A2.25 2.25 0 014.5 9.75h15A2.25 2.25 0 0121.75 12v.75m-8.625-1.2h.375a.375.375 0 110 .75h-.375a.375.375 0 110-.75zm0 3h.375a.375.375 0 110 .75h-.375a.375.375 0 110-.75zm0 3h.375a.375.375 0 110 .75h-.375a.375.375 0 110-.75z" /></svg>,
                          registry_keys: <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="h-4 w-4"><path strokeLinecap="round" strokeLinejoin="round" d="M15.75 5.25a3 3 0 013 3m3 0a6 6 0 01-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1121.75 8.25z" /></svg>,
                          suspicious_apis: <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="h-4 w-4"><path strokeLinecap="round" strokeLinejoin="round" d="M14.25 9.75L16.5 12l-2.25 2.25m-4.5 0L7.5 12l2.25-2.25M6 20.25h12A2.25 2.25 0 0020.25 18V6A2.25 2.25 0 0018 3.75H6A2.25 2.25 0 003.75 6v12A2.25 2.25 0 006 20.25z" /></svg>,
                        };

                        const themeColor = {
                          urls: "text-blue-400 bg-blue-500/10 border-blue-500/20",
                          ips: "text-green-400 bg-green-500/10 border-green-500/20",
                          file_paths: "text-purple-400 bg-purple-500/10 border-purple-500/20",
                          registry_keys: "text-amber-400 bg-amber-500/10 border-amber-500/20",
                          suspicious_apis: "text-red-400 bg-red-500/10 border-red-500/20",
                          others: "text-zinc-400 bg-zinc-500/10 border-zinc-500/20",
                        };

                        return (
                          <div key={category} className="flex flex-col rounded-xl border border-zinc-800 bg-zinc-900/40 overflow-hidden shadow-inner">
                            <div className={`flex items-center justify-between px-4 py-3 border-b border-zinc-800/50 ${themeColor[category]?.split(' ')[1] || 'bg-zinc-800/30'}`}>
                              <div className="flex items-center gap-2">
                                <span className={themeColor[category]?.split(' ')[0] || 'text-zinc-400'}>
                                  {iconMap[category] || <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="h-4 w-4"><path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" /></svg>}
                                </span>
                                <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                                  {category.replace('_', ' ')}
                                </h4>
                              </div>
                              <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-black/40 text-zinc-500 border border-zinc-800">
                                {items.length}
                              </span>
                            </div>
                            <div className="p-4 max-h-[300px] overflow-y-auto space-y-2 custom-scrollbar">
                              {items.map((item, idx) => (
                                <div key={idx} className={`group relative flex items-center justify-between gap-3 p-2.5 rounded-lg border bg-zinc-950/50 hover:bg-zinc-950 transition-all ${themeColor[category] || 'border-zinc-800'}`}>
                                  <span className="font-mono text-[11px] break-all leading-relaxed">{item}</span>
                                  <button 
                                    onClick={() => navigator.clipboard.writeText(item)}
                                    className="opacity-0 group-hover:opacity-100 p-1.5 rounded hover:bg-zinc-800 text-zinc-500 hover:text-zinc-300 transition-all shrink-0"
                                    title="Copy to clipboard"
                                  >
                                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" className="h-3.5 w-3.5">
                                      <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 17.25v3.375c0 .621-.504 1.125-1.125 1.125h-9.75a1.125 1.125 0 01-1.125-1.125V7.875c0-.621.504-1.125 1.125-1.125H6.75a9.06 9.06 0 011.5.124m7.5 10.376h3.375c.621 0 1.125-.504 1.125-1.125V11.25c0-4.46-3.243-8.161-7.5-8.876a9.06 9.06 0 00-1.5-.124H9.375c-.621 0-1.125.504-1.125 1.125v3.5m7.5 10.375H9.375a1.125 1.125 0 01-1.125-1.125v-9.25m12 6.625v-1.875a3.375 3.375 0 00-3.375-3.375h-1.5a1.125 1.125 0 01-1.125-1.125v-1.5a3.375 3.375 0 00-3.375-3.375H9.75" />
                                    </svg>
                                  </button>
                                </div>
                              ))}
                            </div>
                          </div>
                        );
                      })}
                    </div>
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
