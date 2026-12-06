"use client";

/** Client-side PE header probe (first 4 KB): machine, kind, image base, entry, sections. */
export function HeaderProbeCard({ probe }) {
  if (!probe.isPe) {
    return (
      <div role="alert" className="pkb-reveal rounded-lg border border-err/40 bg-err/10 p-4 text-sm text-err">
        {probe.error}
      </div>
    );
  }
  const rows = [
    ["Machine", probe.machineName],
    ["Kind", probe.isDll ? "DLL" : "EXE"],
    ["Format", probe.isPe32Plus ? "PE32+" : "PE32"],
    ["Image base", probe.imageBase],
    ["Entry RVA", probe.entryRva],
    ["Entry VA", probe.entryVa],
  ];
  return (
    <div className="pkb-reveal rounded-lg border border-line bg-bg-1">
      <div className="flex h-10 items-center justify-between border-b border-line bg-bg-2 px-4">
        <h2 className="text-sm font-semibold">Header probe</h2>
        <span
          className={`pkb-badge rounded-sm px-1.5 py-px font-mono text-label font-semibold uppercase ${
            probe.liftable ? "bg-ok/15 text-ok" : "bg-warn/15 text-warn"
          }`}
        >
          {probe.liftable ? "liftable (x64)" : "triage only"}
        </span>
      </div>
      <dl className="grid grid-cols-2 gap-x-6 gap-y-1.5 px-4 py-3 text-sm sm:grid-cols-3">
        {rows.map(([k, v]) => (
          <div key={k}>
            <dt className="text-label font-semibold uppercase tracking-label text-fg-muted">{k}</dt>
            <dd className="tabular font-mono text-fg-0">{v ?? "?"}</dd>
          </div>
        ))}
      </dl>
      {probe.sections?.length > 0 && (
        <table className="code-view w-full border-t border-line text-xs">
          <thead>
            <tr className="bg-bg-2 text-left text-fg-muted">
              <th className="px-4 py-1.5 font-medium">Section</th>
              <th className="px-2 py-1.5 font-medium">VA</th>
              <th className="px-2 py-1.5 text-right font-medium">Size</th>
              <th className="px-4 py-1.5 font-medium">Exec</th>
            </tr>
          </thead>
          <tbody>
            {probe.sections.map((s, i) => (
              <tr key={`${s.name}-${i}`} className="pkb-row border-t border-line">
                <td className="px-4 py-1">{s.name || "(unnamed)"}</td>
                <td className="px-2 py-1">{s.va}</td>
                <td className="tabular px-2 py-1 text-right">{s.size.toLocaleString()}</td>
                <td className="px-4 py-1">{s.executable ? "x" : ""}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {probe.truncated && (
        <p className="border-t border-line px-4 py-2 text-xs text-fg-muted">The section table is beyond the bytes read; the server checks the whole file.</p>
      )}
    </div>
  );
}
