export function PeHeadersView({ peHeaders, meta, filenameFallback }) {
  if (!peHeaders) return null;

  const renderSecurityPill = (label, enabled) => (
    <span
      key={label}
      className={`px-2 py-1 text-xs rounded-full border ${
        enabled
          ? "border-green-800 bg-green-950 text-green-400"
          : "border-red-800 bg-red-950 text-red-400"
      }`}
    >
      {label}: {enabled ? "YES" : "NO"}
    </span>
  );

  const formattedFileSize = meta?.size_bytes
    ? meta.size_bytes > 1024 * 1024
      ? `${(meta.size_bytes / (1024 * 1024)).toFixed(2)} MB`
      : `${(meta.size_bytes / 1024).toFixed(2)} KB`
    : "N/A";

  const compileTime = peHeaders.file_header?.time_date_stamp_utc
    ? new Date(peHeaders.file_header.time_date_stamp_utc).toLocaleString()
    : "N/A";

  return (
    <div className="space-y-6">
      {/* File Metadata Overview Banner */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-950 p-6 shadow-xl">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-zinc-900 border border-zinc-800">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="h-6 w-6 text-zinc-400">
                <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m2.25 0H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
              </svg>
            </div>
            <div>
              <div className="text-xs font-medium text-zinc-500 uppercase tracking-wider">Original Filename</div>
              <div className="text-sm font-semibold text-zinc-200 truncate max-w-[200px]">
                {meta?.filename || filenameFallback}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-zinc-900 border border-zinc-800">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="h-6 w-6 text-zinc-400">
                <path strokeLinecap="round" strokeLinejoin="round" d="M7.5 7.5h-.75A2.25 2.25 0 004.5 9.75v7.5a2.25 2.25 0 002.25 2.25h7.5a2.25 2.25 0 002.25-2.25v-7.5a2.25 2.25 0 00-2.25-2.25h-.75m0-3l-3-3m0 0l-3 3m3-3v11.25m6-2.25h.75a2.25 2.25 0 012.25 2.25v7.5a2.25 2.25 0 01-2.25 2.25h-7.5a2.25 2.25 0 01-2.25-2.25v-.75" />
              </svg>
            </div>
            <div>
              <div className="text-xs font-medium text-zinc-500 uppercase tracking-wider">File Size</div>
              <div className="text-sm font-semibold text-zinc-200">{formattedFileSize}</div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-zinc-900 border border-zinc-800">
              <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="h-6 w-6 text-zinc-400">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <div>
              <div className="text-xs font-medium text-zinc-500 uppercase tracking-wider">Compile Time (UTC)</div>
              <div className="text-sm font-semibold text-zinc-200">{compileTime}</div>
            </div>
          </div>
        </div>
      </div>

      {/* Row 1: Hashes & Security Features */}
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
              <span>{peHeaders.hashes?.md5 || "N/A"}</span>
            </div>
            <div className="flex justify-between border-b border-zinc-900 pb-1">
              <span className="text-zinc-600">SHA-1</span>
              <span>{peHeaders.hashes?.sha1 || "N/A"}</span>
            </div>
            <div className="flex justify-between border-b border-zinc-900 pb-1">
              <span className="text-zinc-600">SHA-256</span>
              <span className="text-zinc-300">{peHeaders.hashes?.sha256 || "N/A"}</span>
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
          {peHeaders.security ? (
            <div className="flex flex-wrap gap-2">
              {renderSecurityPill("ASLR", peHeaders.security.aslr)}
              {renderSecurityPill("DEP / NX", peHeaders.security.dep_nx)}
              {renderSecurityPill("SEH", peHeaders.security.seh)}
              {renderSecurityPill("CFG", peHeaders.security.cfg)}
              {renderSecurityPill("High Entropy VA", peHeaders.security.high_entropy_va)}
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
            <div className="font-medium text-zinc-300">{peHeaders.file_header?.machine_name || "Unknown"}</div>
          </div>
          <div>
            <div className="text-zinc-500 mb-1">Subsystem</div>
            <div className="font-medium text-zinc-300">{peHeaders.optional_header?.subsystem_name || "Unknown"}</div>
          </div>
          <div>
            <div className="text-zinc-500 mb-1">Entry Point</div>
            <div className="font-mono font-medium text-blue-400">{peHeaders.optional_header?.address_of_entry_point || "0x0"}</div>
          </div>
          <div>
            <div className="text-zinc-500 mb-1">Linker Version</div>
            <div className="font-medium text-zinc-300">{peHeaders.optional_header?.linker_version || "N/A"}</div>
          </div>
        </div>
      </div>

      {/* Row 3: Sections Table with Entropy Meter */}
      {peHeaders.sections && peHeaders.sections.length > 0 && (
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
                {peHeaders.sections.map((sec, idx) => (
                  <tr key={idx} className="hover:bg-zinc-900/30 transition-colors">
                    <td className="px-5 py-3 font-bold text-zinc-300">{sec.name}</td>
                    <td className="px-5 py-3 font-mono text-zinc-500">{sec.virtual_address}</td>
                    <td className="px-5 py-3 text-zinc-400">{(sec.virtual_size / 1024).toFixed(2)} KB</td>
                    <td className="px-5 py-3 text-zinc-400">{(sec.raw_size / 1024).toFixed(2)} KB</td>
                    <td className="px-5 py-3">
                      <div className="flex items-center gap-2">
                        <div className="w-16 h-1.5 bg-zinc-800 rounded-full overflow-hidden">
                          <div
                            className={`h-full ${
                              sec.entropy > 7
                                ? "bg-red-500"
                                : sec.entropy > 6
                                ? "bg-yellow-500"
                                : "bg-green-500"
                            }`}
                            style={{ width: `${(sec.entropy / 8) * 100}%` }}
                          ></div>
                        </div>
                        <span className={sec.entropy > 7 ? "text-red-400 font-bold" : "text-zinc-400"}>
                          {sec.entropy?.toFixed(3)}
                        </span>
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
  );
}

