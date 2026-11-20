"use client";

export function InterestingStringsView({ strings }) {
  if (!strings?.interesting) return null;

  const iconMap = {
    urls: (
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="h-4 w-4">
        <path strokeLinecap="round" strokeLinejoin="round" d="M12 21a9.004 9.004 0 008.716-6.747M12 21a9.004 9.004 0 01-8.716-6.747M12 21c2.485 0 4.5-4.03 4.5-9S14.485 3 12 3m0 18c-2.485 0-4.5-4.03-4.5-9s2.015-9 4.5-9m0 18c-5.982 0-10.5-1.582-10.5-3.5M12 3c5.982 0 10.5 1.582 10.5 3.5M12 3C6.018 3 1.5 4.582 1.5 6.5" />
      </svg>
    ),
    ips: (
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="h-4 w-4">
        <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 18.75a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h6m-9 0H3.375a1.125 1.125 0 01-1.125-1.125V14.25m17.25 4.5a1.5 1.5 0 01-3 0m3 0a1.5 1.5 0 00-3 0m3 0h1.125c.621 0 1.129-.504 1.129-1.125V3.375c0-.621-.508-1.125-1.129-1.125H3.375c-.621 0-1.125.504-1.125 1.125v1.5m17.25 4.5H3.375m17.25 0V14.25m-17.25 0v1.5" />
      </svg>
    ),
    file_paths: (
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="h-4 w-4">
        <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 12.75V12A2.25 2.25 0 014.5 9.75h15A2.25 2.25 0 0121.75 12v.75m-8.625-1.2h.375a.375.375 0 110 .75h-.375a.375.375 0 110-.75zm0 3h.375a.375.375 0 110 .75h-.375a.375.375 0 110-.75zm0 3h.375a.375.375 0 110 .75h-.375a.375.375 0 110-.75z" />
      </svg>
    ),
    registry_keys: (
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="h-4 w-4">
        <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 5.25a3 3 0 013 3m3 0a6 6 0 01-7.029 5.912c-.563-.097-1.159.026-1.563.43L10.5 17.25H8.25v2.25H6v2.25H2.25v-2.818c0-.597.237-1.17.659-1.591l6.499-6.499c.404-.404.527-1 .43-1.563A6 6 0 1121.75 8.25z" />
      </svg>
    ),
    suspicious_apis: (
      <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="h-4 w-4">
        <path strokeLinecap="round" strokeLinejoin="round" d="M14.25 9.75L16.5 12l-2.25 2.25m-4.5 0L7.5 12l2.25-2.25M6 20.25h12A2.25 2.25 0 0020.25 18V6A2.25 2.25 0 0018 3.75H6A2.25 2.25 0 003.75 6v12A2.25 2.25 0 006 20.25z" />
      </svg>
    ),
  };

  const themeColor = {
    urls: "text-blue-400 bg-blue-500/10 border-blue-500/20",
    ips: "text-green-400 bg-green-500/10 border-green-500/20",
    file_paths: "text-purple-400 bg-purple-500/10 border-purple-500/20",
    registry_keys: "text-amber-400 bg-amber-500/10 border-amber-500/20",
    suspicious_apis: "text-red-400 bg-red-500/10 border-red-500/20",
  };

  return (
    <details className="group/tray rounded-lg border border-zinc-800 bg-zinc-950 [&_summary::-webkit-details-marker]:hidden">
      <summary className="flex cursor-pointer items-center justify-between p-5 font-semibold text-gray-200 hover:bg-zinc-900 transition-colors">
        <h3 className="text-lg flex items-center gap-2">
          <div className="flex items-center justify-center rounded bg-purple-600/20 p-1.5">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="2" stroke="currentColor" className="h-4 w-4 text-purple-400">
              <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
            </svg>
          </div>
          Interesting Strings Extracted
        </h3>
        <div className="flex h-6 w-6 items-center justify-center rounded border border-zinc-700 bg-zinc-800 text-lg font-mono leading-none transition-colors group-open/tray:after:content-['-'] after:content-['+'] text-zinc-400 group-open/tray:text-red-500"></div>
      </summary>
      <div className="border-t border-zinc-800 p-5 bg-zinc-950/30">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {Object.entries(strings.interesting).map(([category, items]) => {
            if (!items || items.length === 0) return null;

            const categoryStyle = themeColor[category] || "text-zinc-400 bg-zinc-500/10 border-zinc-500/20";
            const textClass = categoryStyle.split(" ")[0];
            const headerBg = categoryStyle.split(" ")[1] || "bg-zinc-800/30";

            return (
              <div
                key={category}
                className="flex flex-col rounded-xl border border-zinc-800 bg-zinc-900/40 overflow-hidden shadow-inner"
              >
                <div
                  className={`flex items-center justify-between px-4 py-3 border-b border-zinc-800/50 ${headerBg}`}
                >
                  <div className="flex items-center gap-2">
                    <span className={textClass}>
                      {iconMap[category] || (
                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" strokeWidth="1.5" stroke="currentColor" className="h-4 w-4">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
                        </svg>
                      )}
                    </span>
                    <h4 className="text-xs font-bold uppercase tracking-wider text-zinc-300">
                      {category.replace("_", " ")}
                    </h4>
                  </div>
                  <span className="text-[10px] font-mono font-bold px-2 py-0.5 rounded-full bg-black/40 text-zinc-500 border border-zinc-800">
                    {items.length}
                  </span>
                </div>
                <div className="p-4 max-h-[300px] overflow-y-auto space-y-2">
                  {items.map((item, idx) => (
                    <div
                      key={idx}
                      className={`group relative flex items-center justify-between gap-3 p-2.5 rounded-lg border bg-zinc-950/50 hover:bg-zinc-950 transition-all ${categoryStyle}`}
                    >
                      <span className="font-mono text-[11px] break-all leading-relaxed">
                        {item}
                      </span>
                      <button
                        onClick={() => navigator.clipboard.writeText(item)}
                        className="opacity-0 group-hover:opacity-100 p-1.5 rounded hover:bg-zinc-800 text-zinc-500 hover:text-zinc-300 transition-all shrink-0 cursor-pointer"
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
  );
}

