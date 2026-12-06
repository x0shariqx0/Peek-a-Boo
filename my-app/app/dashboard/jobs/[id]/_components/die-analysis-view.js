/** Flatten DIE's nested detections (format varies across DIE versions). */
export function normalizeDie(die) {
  const out = [];
  const walk = (obj) => {
    if (!obj) return;
    if (Array.isArray(obj)) return obj.forEach(walk);
    if (typeof obj !== "object") return;
    const type = obj.type || obj.Type || obj.type_name;
    const name = obj.name || obj.string || obj.Name || obj.string_name || obj.info;
    if ((type || name) && !obj.values && !obj.detects) out.push(obj);
    else Object.values(obj).forEach(walk);
  };
  walk(die?.detections || []);
  return out.map((d) => ({
    type: String(d.type || d.Type || d.type_name || "unknown").toLowerCase(),
    name: d.name || d.Name || "Unknown",
    version: d.version || d.Version || "",
    info: d.info || d.Info || "",
    string: d.string || "",
  }));
}

// Packers and protectors are what an analyst acts on; they lead the card.
const ATTENTION = new Set(["packer", "protector", "cryptor", "installer", "sfx", "joiner", "patcher"]);
const ORDER = ["compiler", "linker", "library", "debug data"];
const LABEL = { library: "Runtime", "debug data": "Debug data", sfx: "SFX" };

function label(type) {
  return LABEL[type] || type.replace(/^./, (c) => c.toUpperCase());
}

/** File types DIE recognised (PE64, PE32, …), from its detect blocks. */
function fileTypes(die) {
  const out = new Set();
  const walk = (o) => {
    if (Array.isArray(o)) return o.forEach(walk);
    if (!o || typeof o !== "object") return;
    if (o.filetype) out.add(o.filetype);
    Object.values(o).forEach(walk);
  };
  walk(die?.detections || []);
  return [...out];
}

function Tags({ text }) {
  const parts = String(text)
    .split(/,\s*/)
    .map((t) => t.trim())
    .filter(Boolean);
  return parts.map((t) => (
    <span key={t} className="rounded-sm border border-line-strong px-1.5 py-px font-mono text-label text-fg-2">
      {t}
    </span>
  ));
}

/**
 * Detect It Easy, read as a build profile: packer or protector findings first
 * (crimson), then the IDE/tool as the headline, then compiler, linker, runtime
 * and debug records as a spec list. The raw DIE string stays on hover.
 */
export function DieAnalysisView({ die }) {
  if (!die) return null;
  const failed = die.status === "error";
  const rows = failed ? [] : normalizeDie(die);
  const types = failed ? [] : fileTypes(die);
  const alerts = rows.filter((r) => ATTENTION.has(r.type));
  const tools = rows.filter((r) => r.type === "tool");
  const rest = rows
    .filter((r) => !ATTENTION.has(r.type) && r.type !== "tool")
    .sort((a, b) => (ORDER.indexOf(a.type) + 1 || 99) - (ORDER.indexOf(b.type) + 1 || 99));

  return (
    <section className="rounded-lg border border-line bg-bg-1" aria-labelledby="die-title">
      <header className="flex items-baseline justify-between gap-3 border-b border-line px-5 py-3">
        <div className="flex items-baseline gap-3">
          <h2 id="die-title" className="text-base font-semibold">
            Toolchain
          </h2>
          <span className="font-mono text-xs text-fg-muted">Detect It Easy</span>
        </div>
        {types.length > 0 && <span className="font-mono text-xs text-fg-1">{types.join(" · ")}</span>}
      </header>

      {failed ? (
        <p role="alert" className="break-words px-5 py-4 text-sm text-err">
          DIE did not finish: {die.message || die.stderr}
        </p>
      ) : rows.length === 0 ? (
        <p className="px-5 py-6 text-sm text-fg-muted">No compiler, linker or packer signature matched.</p>
      ) : (
        <>
          {alerts.length > 0 ? (
            <ul className="border-b border-line bg-accent-weak">
              {alerts.map((r, i) => (
                <li key={`${r.name}-${i}`} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 px-5 py-2.5" title={r.string}>
                  <span className="font-mono text-label font-semibold uppercase text-accent-text">{label(r.type)}</span>
                  <span className="text-sm font-semibold text-fg-0">{r.name}</span>
                  {r.version && <span className="tabular font-mono text-xs text-fg-1">{r.version}</span>}
                  {r.info && <Tags text={r.info} />}
                </li>
              ))}
            </ul>
          ) : (
            <p className="flex items-center gap-2 border-b border-line px-5 py-2 text-xs text-fg-muted">
              <span aria-hidden="true" className="h-1.5 w-1.5 rounded-full bg-ok" />
              No packer or protector signature
            </p>
          )}

          {tools.map((r, i) => (
            <div key={`${r.name}-${i}`} className="px-5 pb-1 pt-3.5" title={r.string}>
              <div className="text-label text-fg-muted">Built with</div>
              <div className="mt-0.5 flex flex-wrap items-baseline gap-x-2">
                <span className="text-body font-semibold text-fg-0">{r.name}</span>
                {r.version && <span className="tabular font-mono text-sm text-fg-1">{r.version}</span>}
              </div>
            </div>
          ))}

          <dl className="grid grid-cols-[6rem_minmax(0,1fr)] gap-x-4 px-5 py-3">
            {rest.map((r, i) => (
              <div key={`${r.type}-${r.name}-${i}`} className="contents" title={r.string}>
                <dt className="py-1.5 text-xs text-fg-muted">{label(r.type)}</dt>
                <dd className="flex min-w-0 flex-wrap items-baseline gap-x-2 gap-y-1 py-1.5">
                  {r.type === "debug data" && r.info ? (
                    <Tags text={r.info} />
                  ) : (
                    <>
                      <span className="text-dense text-fg-0">{r.name}</span>
                      {r.version && <span className="tabular font-mono text-xs text-fg-1">{r.version}</span>}
                      {r.info && <Tags text={r.info} />}
                    </>
                  )}
                </dd>
              </div>
            ))}
          </dl>
        </>
      )}
    </section>
  );
}
