export function DieAnalysisView({ die }) {
  if (!die) return null;

  return (
    <details className="group/tray rounded-lg border border-zinc-800 bg-zinc-950 [&_summary::-webkit-details-marker]:hidden" open>
      <summary className="flex cursor-pointer items-center justify-between p-5 font-semibold text-gray-200 hover:bg-zinc-900 transition-colors">
        <h3 className="text-lg flex items-center gap-2">
          <div className="flex items-center justify-center rounded bg-blue-600/20 p-1.5">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" className="h-4 w-4 text-blue-500">
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
            </svg>
          </div>
          Detect It Easy (DIE)
        </h3>
        <div className="flex h-6 w-6 items-center justify-center rounded border border-zinc-700 bg-zinc-800 text-lg font-mono leading-none transition-colors group-open/tray:after:content-['-'] after:content-['+'] text-zinc-400 group-open/tray:text-red-500"></div>
      </summary>
      <div className="border-t border-zinc-800 p-5 text-sm text-gray-300 bg-zinc-950/50">
        {die.status === "error" ? (
          <p className="text-red-400">
            DIE analysis failed: {die.message || die.stderr}
          </p>
        ) : (() => {
          const detections = die.detections || [];
          const normalizedDetections = [];

          function extractDetections(obj) {
            if (!obj) return;
            if (Array.isArray(obj)) {
              obj.forEach(extractDetections);
            } else if (typeof obj === "object") {
              const type = obj.type || obj.Type || obj.type_name;
              const name =
                obj.name || obj.string || obj.Name || obj.string_name || obj.info;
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
                    <details
                      key={idx}
                      className="group/item overflow-hidden rounded-lg border border-zinc-800/50 bg-zinc-900/30"
                      open
                    >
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
                            <div className="col-span-9 font-mono text-zinc-400 bg-zinc-800/30 px-2 py-0.5 rounded w-fit">
                              {version}
                            </div>
                          </div>
                        )}
                      </div>
                    </details>
                  );
                })}
              </div>
            );
          }

          return (
            <p className="text-gray-500 italic">
              No specific compiler or packer detected.
            </p>
          );
        })()}
      </div>
    </details>
  );
}

