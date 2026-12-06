import { CopyButton } from "./copy-button";
import { sectionColorsByIndex } from "./entropy-chart";

function bytes(n) {
  if (n == null || Number.isNaN(Number(n))) return "N/A";
  n = Number(n);
  if (n >= 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(2)} MB`;
  if (n >= 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${n} B`;
}

function hexNum(v) {
  if (v == null || v === "") return "N/A";
  return typeof v === "number" ? `0x${v.toString(16)}` : String(v);
}

const SUBSYSTEMS = {
  IMAGE_SUBSYSTEM_WINDOWS_CUI: "Windows console",
  IMAGE_SUBSYSTEM_WINDOWS_GUI: "Windows GUI",
  IMAGE_SUBSYSTEM_NATIVE: "Native (driver)",
  IMAGE_SUBSYSTEM_EFI_APPLICATION: "EFI application",
  IMAGE_SUBSYSTEM_EFI_BOOT_SERVICE_DRIVER: "EFI boot driver",
  IMAGE_SUBSYSTEM_EFI_RUNTIME_DRIVER: "EFI runtime driver",
  IMAGE_SUBSYSTEM_WINDOWS_CE_GUI: "Windows CE GUI",
  IMAGE_SUBSYSTEM_POSIX_CUI: "POSIX console",
  IMAGE_SUBSYSTEM_XBOX: "Xbox",
};

function machineName(fh) {
  const n = fh?.machine_name?.replace(/^IMAGE_FILE_MACHINE_/, "");
  return n || fh?.machine || "Unknown";
}

function humanFlag(f) {
  return String(f).toLowerCase().replaceAll("_", " ");
}

/** R/W/X from IMAGE_SCN_MEM_* in the section characteristics. */
function perms(ch) {
  const v = typeof ch === "string" ? parseInt(ch, 16) : Number(ch);
  if (!Number.isFinite(v)) return null;
  return { r: (v & 0x40000000) !== 0, w: (v & 0x80000000) !== 0, x: (v & 0x20000000) !== 0 };
}

const MITIGATIONS = [
  ["aslr", "ASLR", "Randomised load address"],
  ["high_entropy_va", "High-entropy VA", "64-bit ASLR range"],
  ["dep_nx", "DEP / NX", "Data pages not executable"],
  ["cfg", "CFG", "Control Flow Guard"],
  ["seh", "SEH", "Exception handlers allowed"],
  ["force_integrity", "Force integrity", "Signature checked on load"],
];

/** Shield emblem: filled with a check when the mitigation is on, hollow and struck when off. */
function Shield({ on }) {
  return (
    <svg viewBox="0 0 24 28" className="h-7 w-6 shrink-0" aria-hidden="true">
      <path
        d="M12 1.5 21.5 5v8.2c0 6-4 10.6-9.5 13.3C6.5 23.8 2.5 19.2 2.5 13.2V5Z"
        fill={on ? "color-mix(in srgb, var(--ok) 16%, transparent)" : "none"}
        stroke={on ? "var(--ok)" : "var(--fg-muted)"}
        strokeWidth="1.5"
        strokeDasharray={on ? undefined : "3 2.5"}
        strokeLinejoin="round"
      />
      {on ? (
        <path d="m8 13.8 2.8 2.8L16.5 11" fill="none" stroke="var(--ok)" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      ) : (
        <path d="M8.5 10.5l7 7m0-7-7 7" fill="none" stroke="var(--warn)" strokeWidth="1.6" strokeLinecap="round" />
      )}
    </svg>
  );
}

function Panel({ title, aside, children, className = "" }) {
  return (
    <section className={`rounded-lg border border-line bg-bg-1 ${className}`}>
      <header className="flex items-baseline justify-between gap-3 border-b border-line px-5 py-3">
        <h2 className="text-base font-semibold text-fg-0">{title}</h2>
        {aside && <span className="tabular font-mono text-xs text-fg-muted">{aside}</span>}
      </header>
      {children}
    </section>
  );
}

export function PeHeadersView({ peHeaders, meta, filenameFallback, entropyThreshold = 7.2 }) {
  if (!peHeaders) return null;

  const fh = peHeaders.file_header || {};
  const oh = peHeaders.optional_header || {};
  const sec = peHeaders.security;
  const compileTime = fh.time_date_stamp_utc ? new Date(fh.time_date_stamp_utc).toLocaleString() : "N/A";

  const hashes = [
    ["MD5", peHeaders.hashes?.md5],
    ["SHA-1", peHeaders.hashes?.sha1],
    ["SHA-256", peHeaders.hashes?.sha256],
    ["Imphash", peHeaders.hashes?.imphash],
  ].filter(([, v], i) => i < 3 || v);

  const enabled = sec ? MITIGATIONS.filter(([k]) => sec[k]).length : 0;
  const known = sec ? MITIGATIONS.filter(([k]) => k in sec) : [];

  const spec = [
    ["Format", oh.magic_name || "N/A", true],
    ["Machine", machineName(fh), true],
    ["Subsystem", SUBSYSTEMS[oh.subsystem_name] || humanFlag(oh.subsystem_name?.replace(/^IMAGE_SUBSYSTEM_/, "") || "Unknown"), false],
    ["Entry point", oh.address_of_entry_point || "0x0", true],
    ["Image base", oh.image_base || "N/A", true],
    ["Image size", bytes(oh.size_of_image), true],
    ["Sections", fh.number_of_sections ?? peHeaders.sections?.length ?? "N/A", true],
    ["Linker", oh.linker_version || "N/A", true],
    ["OS version", oh.os_version || "N/A", true],
    ["Checksum", oh.checksum && oh.checksum !== "0x0" ? oh.checksum : "not set", true],
  ];
  const flags = fh.characteristics_flags || [];

  const colors = sectionColorsByIndex(peHeaders.sections || []);

  return (
    <div className="space-y-6">
      {/* File identity */}
      <div className="grid gap-px overflow-hidden rounded-lg border border-line bg-line md:grid-cols-3">
        {[
          ["Original filename", meta?.filename || filenameFallback, false],
          ["File size", meta?.size_bytes ? `${bytes(meta.size_bytes)} (${Number(meta.size_bytes).toLocaleString()} bytes)` : "N/A", true],
          ["Compile time (UTC)", compileTime, true],
        ].map(([label, value, mono]) => (
          <div key={label} className="min-w-0 bg-bg-1 px-5 py-3.5">
            <div className="text-xs text-fg-muted">{label}</div>
            <div className={`mt-0.5 truncate text-sm font-semibold text-fg-0 ${mono ? "tabular font-mono" : ""}`} title={String(value)}>
              {value}
            </div>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Hashes: copy on row hover, like the strings list */}
        <Panel title="File hashes">
          <ul className="py-1.5">
            {hashes.map(([label, value]) => (
              <li key={label} className="pkb-row group flex items-center gap-3 px-5 py-1.5">
                <span className="w-16 shrink-0 text-xs text-fg-muted">{label}</span>
                <span className="tabular min-w-0 flex-1 select-all break-all font-mono text-xs text-fg-0">{value || "N/A"}</span>
                {value && <CopyButton value={value} label={`${label} hash`} />}
              </li>
            ))}
          </ul>
        </Panel>

        {/* Mitigations as shield badges */}
        <Panel title="Security features" aside={sec ? `${enabled} of ${known.length} enabled` : null}>
          {sec ? (
            <ul className="grid grid-cols-1 gap-px bg-line sm:grid-cols-2 2xl:grid-cols-3">
              {known.map(([key, label, hint]) => {
                const on = Boolean(sec[key]);
                return (
                  <li key={key} className="flex items-center gap-3 bg-bg-1 px-4 py-3" title={`${label}: ${on ? "enabled" : "not enabled"}. ${hint}.`}>
                    <Shield on={on} />
                    <div className="min-w-0">
                      <div className={`whitespace-nowrap font-mono text-dense font-semibold ${on ? "text-fg-0" : "text-fg-2"}`}>{label}</div>
                      <div className="truncate text-label text-fg-muted">
                        <span className={`font-mono font-medium ${on ? "text-ok" : "text-warn"}`}>{on ? "on" : "off"}</span> · {hint}
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : (
            <p className="px-5 py-4 text-sm text-fg-muted">No security data in this report.</p>
          )}
        </Panel>
      </div>

      {/* Architecture: a spec sheet with 1px dividers */}
      <Panel title="PE architecture" aside={fh.machine ? `machine ${fh.machine}` : null}>
        <dl className="grid grid-cols-2 gap-px bg-line sm:grid-cols-3 xl:grid-cols-5">
          {spec.map(([label, value, mono]) => (
            <div key={label} className="min-w-0 bg-bg-1 px-5 py-3">
              <dt className="text-label text-fg-muted">{label}</dt>
              <dd className={`mt-0.5 truncate text-dense ${mono ? "tabular font-mono" : ""} ${value === "not set" ? "text-fg-muted" : "text-fg-0"}`} title={String(value)}>
                {value}
              </dd>
            </div>
          ))}
        </dl>
        {flags.length > 0 && (
          <div className="flex flex-wrap items-center gap-1.5 border-t border-line px-5 py-2.5">
            <span className="mr-1 text-label text-fg-muted">Characteristics</span>
            {flags.map((f) => (
              <span key={f} className="rounded-sm border border-line-strong px-1.5 py-px font-mono text-label text-fg-2">
                {humanFlag(f)}
              </span>
            ))}
          </div>
        )}
      </Panel>

      {/* Sections: colour per section matches the entropy chart */}
      {peHeaders.sections && peHeaders.sections.length > 0 && (
        <section className="pkb-defer overflow-hidden rounded-lg border border-line bg-bg-1" aria-labelledby="pe-sections-title">
          <header className="flex items-baseline justify-between gap-3 border-b border-line px-5 py-3">
            <h2 id="pe-sections-title" className="text-base font-semibold text-fg-0">
              PE sections
            </h2>
            <span className="font-mono text-xs text-fg-muted">colours match the entropy chart</span>
          </header>
          <div className="overflow-x-auto">
            <table className="tabular w-full text-left text-xs">
              <thead className="border-b border-line text-label text-fg-muted">
                <tr>
                  <th className="px-5 py-2 font-medium">Name</th>
                  <th className="px-3 py-2 font-medium" title="Memory permissions: read, write, execute">
                    Perms
                  </th>
                  <th className="px-3 py-2 text-right font-medium">Virtual address</th>
                  <th className="px-3 py-2 text-right font-medium">Virtual size</th>
                  <th className="px-3 py-2 text-right font-medium">Raw offset</th>
                  <th className="px-3 py-2 text-right font-medium">Raw size</th>
                  <th className="px-5 py-2 font-medium">Entropy</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--border)]">
                {peHeaders.sections.map((s, idx) => {
                  const color = colors[idx] || "var(--fg-muted)";
                  const p = perms(s.characteristics);
                  const e = Number(s.entropy);
                  const hot = e >= entropyThreshold;
                  return (
                    <tr key={idx} className="pkb-row">
                      <td className="px-5 py-2.5">
                        <span className="flex items-center gap-2">
                          <span aria-hidden="true" className="h-2.5 w-2.5 shrink-0 rounded-sm" style={{ background: color }} />
                          <span className="font-mono font-semibold text-fg-0">{s.name}</span>
                        </span>
                      </td>
                      <td className="px-3 py-2.5 font-mono" title={s.characteristics}>
                        {p ? (
                          <span aria-label={`${p.r ? "read " : ""}${p.w ? "write " : ""}${p.x ? "execute" : ""}`.trim() || "no access"}>
                            <span className={p.r ? "text-fg-1" : "text-fg-faint"}>{p.r ? "R" : "-"}</span>
                            <span className={p.w ? "text-fg-1" : "text-fg-faint"}>{p.w ? "W" : "-"}</span>
                            <span className={p.x ? (p.w ? "font-semibold text-accent-text" : "text-fg-1") : "text-fg-faint"}>{p.x ? "X" : "-"}</span>
                          </span>
                        ) : (
                          <span className="text-fg-faint">?</span>
                        )}
                      </td>
                      <td className="px-3 py-2.5 text-right font-mono text-fg-2">{hexNum(s.virtual_address)}</td>
                      <td className="px-3 py-2.5 text-right font-mono text-fg-2">{bytes(s.virtual_size)}</td>
                      <td className="px-3 py-2.5 text-right font-mono text-fg-2">{hexNum(s.raw_offset)}</td>
                      <td className="px-3 py-2.5 text-right font-mono text-fg-2">{bytes(s.raw_size)}</td>
                      <td className="px-5 py-2.5">
                        <div className="flex items-center gap-2.5">
                          {/* 0–8 bar in the section colour; the notch marks the packed/encrypted threshold */}
                          <div aria-hidden="true" className="relative h-1.5 w-24 bg-bg-hover">
                            <div className="absolute inset-y-0 left-0" style={{ width: `${(Math.min(8, e || 0) / 8) * 100}%`, background: color }} />
                            <span className="absolute -inset-y-0.5 w-px bg-accent" style={{ left: `${(entropyThreshold / 8) * 100}%` }} />
                          </div>
                          <span className={`font-mono ${hot ? "font-semibold text-accent-text" : "text-fg-1"}`}>{Number.isFinite(e) ? e.toFixed(2) : "N/A"}</span>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
