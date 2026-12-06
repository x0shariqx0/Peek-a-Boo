import { normalizeDie } from "./die-analysis-view";

const MITIGATIONS = [
  ["aslr", "ASLR"],
  ["dep_nx", "DEP"],
  ["cfg", "CFG"],
  ["high_entropy_va", "HEVA"],
  ["seh", "SEH"],
];

function Cell({ label, children, tone = "", title }) {
  return (
    <div className="flex min-w-0 flex-col justify-between border-b border-r border-line px-4 py-2.5" title={title}>
      <dt className="text-label leading-tight text-fg-muted">{label}</dt>
      <dd className={`mt-1 truncate text-dense font-medium ${tone || "text-fg-0"}`}>{children}</dd>
    </div>
  );
}

/**
 * One-glance triage verdict inputs: format, toolchain, packer, capability
 * and indicator counts, entropy, missing mitigations. Counts only; the
 * sections below hold the evidence.
 */
export function TriageSummary({ analysis }) {
  const pe = analysis?.pe_headers || {};
  const die = normalizeDie(analysis?.die);
  const strings = analysis?.strings || {};
  const entropy = analysis?.entropy;
  const capaRules = Object.values(analysis?.capa?.rules || {}).filter((r) => !String(r?.meta?.namespace || "").startsWith("internal"));
  const attack = new Set(capaRules.flatMap((r) => (r.meta?.attack || []).map((a) => a?.id || a)));

  const magic = pe.optional_header?.magic;
  const format = magic === "0x20b" ? "PE32+" : magic === "0x10b" ? "PE32" : "PE";
  const machine = (pe.file_header?.machine_name || "").replace("IMAGE_FILE_MACHINE_", "").toLowerCase();
  const compiler = die.find((d) => d.type === "compiler");
  const packer = die.find((d) => ["packer", "protector", "cryptor"].includes(d.type));

  const ranked = strings.ranked || [];
  const strong = ranked.filter((r) => r.score >= 60 && !r.tags?.includes("common")).length;
  const apis = ranked.filter((r) => r.category === "suspicious_apis" && !r.tags?.includes("common")).length;
  const highRegions = entropy?.high_regions?.length ?? (pe.sections || []).filter((s) => s.entropy >= 7.2).length;
  const missing = MITIGATIONS.filter(([k]) => pe.security && pe.security[k] === false).map(([, l]) => l);

  return (
    <div className="pkb-reveal overflow-hidden rounded-lg border border-line bg-bg-1">
    <dl className="-mb-px -mr-px grid grid-cols-2 sm:grid-cols-4 xl:grid-cols-8">
      <Cell label="format">
        <span className="font-mono">
          {format} {machine}
        </span>
      </Cell>
      <Cell label="compiler" title={compiler?.name}>
        {compiler ? `${compiler.name}${compiler.version ? ` ${compiler.version}` : ""}` : <span className="text-fg-muted">unknown</span>}
      </Cell>
      <Cell
        label="packer / protector"
        tone={packer ? "text-accent-text" : highRegions ? "text-warn" : "text-fg-muted"}
        title={!packer && highRegions ? "Detect It Easy matched no packer signature, but the file has high-entropy regions; an unknown packer or encrypted data is possible." : undefined}
      >
        {packer ? packer.name : highRegions ? "no DIE signature · high entropy" : "none detected by DIE"}
      </Cell>
      <Cell label="capabilities" tone={analysis?.capa?.status === "error" ? "text-err" : ""} title={analysis?.capa?.message}>
        <span className="tabular font-mono">{analysis?.capa?.status === "error" ? "not run" : capaRules.length}</span>
        {attack.size > 0 && <span className="ml-1.5 font-mono text-xs text-accent-text">{attack.size} ATT&amp;CK</span>}
      </Cell>
      <Cell label="indicators" tone={strong ? "text-fg-0" : "text-fg-muted"} title="Ranked string indicators scoring 60 or more">
        <span className="tabular font-mono">{ranked.length ? strong : "–"}</span>
      </Cell>
      <Cell label="suspicious APIs" tone={apis ? "text-warn" : "text-fg-muted"}>
        <span className="tabular font-mono">{ranked.length ? apis : "–"}</span>
      </Cell>
      <Cell label="entropy" tone={highRegions ? "text-accent-text" : ""}>
        <span className="tabular font-mono">{entropy?.overall != null ? entropy.overall.toFixed(2) : "–"}</span>
        <span className="ml-1.5 font-mono text-xs text-fg-muted">
          {highRegions} high
        </span>
      </Cell>
      <Cell label="mitigations missing" tone={missing.length ? "text-warn" : "text-ok"}>
        {pe.security ? (missing.length ? missing.join(" · ") : "none") : "–"}
      </Cell>
    </dl>
    </div>
  );
}
