export function CapaCapabilitiesView({ capa }) {
  if (!capa) return null;

  return (
    <details className="group/tray rounded-lg border border-zinc-800 bg-zinc-950 [&_summary::-webkit-details-marker]:hidden">
      <summary className="flex cursor-pointer items-center justify-between p-5 font-semibold text-gray-200 hover:bg-zinc-900 transition-colors">
        <h3 className="text-lg flex items-center gap-2">
          <div className="flex items-center justify-center rounded bg-red-600/20 p-1.5">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" className="h-4 w-4 text-red-500">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z" />
            </svg>
          </div>
          CAPA Capabilities (Mandiant)
        </h3>
        <div className="flex h-6 w-6 items-center justify-center rounded border border-zinc-700 bg-zinc-800 text-lg font-mono leading-none transition-colors group-open/tray:after:content-['-'] after:content-['+'] text-zinc-400 group-open/tray:text-red-500"></div>
      </summary>
      <div className="border-t border-zinc-800 p-5">
        {capa.status === "error" ? (
          <p className="text-sm text-red-400">
            CAPA analysis failed: {capa.message || capa.stderr}
          </p>
        ) : capa.rules ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {Object.keys(capa.rules)
              .filter((key) => capa.rules[key].meta?.namespace !== "internal")
              .map((rule) => (
                <div
                  key={rule}
                  className="p-3 bg-zinc-900 rounded border border-zinc-800 text-sm"
                >
                  <span className="text-red-400 block font-medium mb-1">{rule}</span>
                  <span className="text-xs text-gray-500">
                    {capa.rules[rule].meta?.namespace || "general"}
                  </span>
                </div>
              ))}
          </div>
        ) : (
          <pre className="text-xs text-gray-400 overflow-x-auto">
            {JSON.stringify(capa, null, 2)}
          </pre>
        )}
      </div>
    </details>
  );
}

