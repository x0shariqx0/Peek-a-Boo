"use client";

import { useMemo, useState } from "react";

function attackOf(a) {
  if (!a) return null;
  if (typeof a === "string") {
    // "Tactic::Technique [T1234]" (capa text form)
    const m = a.match(/^(.*?)::(.*?)(?:\s*\[(T[\d.]+)\])?$/);
    return m
      ? { tactic: m[1], technique: m[2], id: m[3] || "" }
      : { tactic: "", technique: a, id: "" };
  }
  return {
    tactic: a.tactic || a.parts?.[0] || "",
    technique: [a.technique, a.subtechnique].filter(Boolean).join(" / "),
    id: a.id || "",
  };
}

function mbcOf(m) {
  if (typeof m === "string") return m;
  return [
    [m.objective, m.behavior, m.method].filter(Boolean).join(" › "),
    m.id ? `[${m.id}]` : "",
  ]
    .filter(Boolean)
    .join(" ");
}

/** Match locations from capa JSON: v7+ lists [address, result] pairs, older versions key by address. */
function addressesOf(matches) {
  const out = [];
  const push = (a) => {
    if (a == null) return;
    if (typeof a === "number") out.push(a);
    else if (typeof a === "string" && /^(0x)?[0-9a-f]+$/i.test(a))
      out.push(parseInt(a, a.startsWith("0x") ? 16 : 10));
    else if (typeof a === "object" && typeof a.value === "number")
      out.push(a.value);
  };
  if (Array.isArray(matches))
    matches.forEach((m) => push(Array.isArray(m) ? m[0] : m));
  else if (matches && typeof matches === "object")
    Object.keys(matches).forEach(push);
  return out;
}

function count(matches) {
  return Array.isArray(matches)
    ? matches.length
    : matches
      ? Object.keys(matches).length
      : 0;
}

function title(s) {
  return s.replaceAll("-", " ").replace(/^./, (c) => c.toUpperCase());
}

/**
 * capa capabilities, grouped by namespace root. ATT&CK tactics sit above the
 * list as filters; each rule shows its namespace path, ATT&CK technique ids and
 * match count, and opens to its description, MBC behaviours and match addresses.
 * Library rules (helpers such as "contain loop") are hidden by default, as in
 * capa's own report.
 */
export function CapaCapabilitiesView({ capa }) {
  const [query, setQuery] = useState("");
  const [tactic, setTactic] = useState(null);
  const [showLib, setShowLib] = useState(false);
  const [open, setOpen] = useState(() => new Set());

  const { rules, libCount } = useMemo(() => {
    const out = [];
    let lib = 0;
    for (const [name, rule] of Object.entries(capa?.rules || {})) {
      const meta = rule?.meta || {};
      if (
        meta.namespace === "internal" ||
        meta.namespace?.startsWith("internal/")
      )
        continue;
      if (meta.lib) lib += 1;
      const ns = meta.namespace || "general";
      const scope = meta.scopes?.static || meta.scope || "";
      out.push({
        name,
        ns,
        root: ns.split("/")[0],
        path: ns.split("/").slice(1),
        lib: Boolean(meta.lib),
        scope: typeof scope === "string" ? scope.replaceAll("_", " ") : "",
        matches: count(rule.matches),
        addrs: addressesOf(rule.matches),
        description: meta.description || "",
        attack: (meta.attack || []).map(attackOf).filter(Boolean),
        mbc: (meta.mbc || []).map(mbcOf).filter(Boolean),
        refs: meta.references || [],
      });
    }
    return { rules: out, libCount: lib };
  }, [capa]);

  const tactics = useMemo(() => {
    const m = new Map();
    for (const r of rules)
      if (!r.lib || showLib)
        for (const t of new Set(r.attack.map((a) => a.tactic).filter(Boolean)))
          m.set(t, (m.get(t) || 0) + 1);
    return [...m.entries()].sort(
      (a, b) => b[1] - a[1] || a[0].localeCompare(b[0]),
    );
  }, [rules, showLib]);

  const q = query.trim().toLowerCase();
  const groups = useMemo(() => {
    const m = new Map();
    for (const r of rules) {
      if (r.lib && !showLib) continue;
      if (tactic && !r.attack.some((a) => a.tactic === tactic)) continue;
      if (
        q &&
        !`${r.name} ${r.ns} ${r.attack.map((a) => `${a.id} ${a.technique}`).join(" ")} ${r.mbc.join(" ")}`
          .toLowerCase()
          .includes(q)
      )
        continue;
      if (!m.has(r.root)) m.set(r.root, []);
      m.get(r.root).push(r);
    }
    for (const list of m.values())
      list.sort(
        (a, b) =>
          b.attack.length - a.attack.length || a.name.localeCompare(b.name),
      );
    return [...m.entries()].sort(
      (a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]),
    );
  }, [rules, showLib, tactic, q]);

  if (!capa) return null;
  const visibleRules = rules.filter((r) => showLib || !r.lib);
  const total = visibleRules.length;
  const techniques = new Set(
    visibleRules.flatMap((r) => r.attack.map((a) => a.id || a.technique)),
  ).size;
  const shown = groups.reduce((n, [, r]) => n + r.length, 0);
  const failed = capa.status === "error";
  const timedOut = failed && /timed out/i.test(capa.message || "");

  const toggle = (name) =>
    setOpen((s) => {
      const n = new Set(s);
      n.has(name) ? n.delete(name) : n.add(name);
      return n;
    });

  return (
    <section
      className="rounded-lg border border-line bg-bg-1"
      aria-labelledby="capa-title"
    >
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3">
        <div className="flex items-baseline gap-3">
          <h2 id="capa-title" className="text-base font-semibold">
            Capabilities
          </h2>
          <span className="tabular font-mono text-xs text-fg-muted">
            {failed ? (
              <>capa · not run{timedOut ? " (timed out)" : ""}</>
            ) : (
              <>
                capa · {total} capabilit{total === 1 ? "y" : "ies"} ·{" "}
                {techniques} ATT&amp;CK technique{techniques === 1 ? "" : "s"}
              </>
            )}
          </span>
        </div>
        {!failed && (
          <div className="flex w-full min-w-0 items-center gap-4 sm:w-auto">
            {libCount > 0 && (
              <label
                className="flex min-h-6 shrink-0 cursor-pointer items-center gap-1.5 text-label text-fg-muted"
                title="capa library rules are building blocks other rules use, such as loops and arithmetic"
              >
                <input
                  type="checkbox"
                  checked={showLib}
                  onChange={(e) => setShowLib(e.target.checked)}
                />
                library rules{" "}
                <span className="tabular font-mono">{libCount}</span>
              </label>
            )}
            {rules.length > 6 && (
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Filter name, T-id, namespace…"
                aria-label="Filter capabilities"
                className="min-w-0 flex-1 rounded-md border border-control bg-bg-0 px-2 py-1 font-mono text-xs sm:w-56 sm:flex-none text-fg-0 outline-none placeholder:text-fg-muted focus:border-accent focus:ring-2 focus:ring-[var(--accent-ring)]"
              />
            )}
          </div>
        )}
      </header>

      {!failed && tactics.length > 0 && (
        <div className="flex flex-wrap items-center gap-1.5 border-b border-line px-5 py-2.5">
          <span className="mr-1 text-label text-fg-muted">
            ATT&amp;CK tactics
          </span>
          {tactics.map(([t, n]) => {
            const on = tactic === t;
            return (
              <button
                key={t}
                type="button"
                aria-pressed={on}
                onClick={() => setTactic(on ? null : t)}
                className={`pkb-press flex items-center gap-1.5 rounded-sm border px-2 py-0.5 text-xs transition-colors duration-(--dur-fast) ${
                  on
                    ? "border-accent bg-accent-weak text-fg-0"
                    : "border-line-strong text-fg-1 hover:bg-bg-hover"
                }`}
              >
                {t}
                <span className="tabular font-mono text-label text-fg-muted">
                  {n}
                </span>
              </button>
            );
          })}
        </div>
      )}

      <div className="max-h-[560px] overflow-y-auto">
        {failed ? (
          <div role="alert" className="space-y-1.5 px-5 py-4 text-sm">
            <p className="text-err">
              capa did not finish: {capa.message || capa.stderr}
            </p>
            <p className="text-fg-muted">
              {timedOut
                ? "No capabilities were assessed, so this is not a clean result. capa runs under a time limit per sample, and large or heavily packed binaries can exceed it. The other triage results are complete. Timed-out results are not cached, so submitting the file again runs capa again."
                : "No capabilities were assessed, so this is not a clean result. The other triage results are complete."}
            </p>
          </div>
        ) : total === 0 ? (
          <p className="px-5 py-6 text-sm text-fg-muted">
            No capabilities matched
            {libCount
              ? ` (${libCount} library rule${libCount === 1 ? "" : "s"} hidden)`
              : ""}
            .
          </p>
        ) : shown === 0 ? (
          <p className="px-5 py-6 text-sm text-fg-muted">
            Nothing matches this filter.
          </p>
        ) : (
          groups.map(([root, list]) => (
            <div key={root}>
              <div className="sticky top-0 z-[1] flex items-center justify-between border-b border-line bg-bg-2 px-5 py-1.5">
                <span className="text-xs font-semibold text-fg-1">
                  {title(root)}
                </span>
                <span className="tabular font-mono text-label text-fg-muted">
                  {list.length}
                </span>
              </div>
              <ul>
                {list.map((r) => {
                  const isOpen = open.has(r.name);
                  return (
                    <li
                      key={r.name}
                      className="border-b border-line last:border-b-0"
                    >
                      <button
                        type="button"
                        aria-expanded={isOpen}
                        onClick={() => toggle(r.name)}
                        className="pkb-row grid w-full grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 px-5 py-2.5 text-left"
                      >
                        <span className="min-w-0">
                          <span className="flex items-center gap-2">
                            <svg
                              viewBox="0 0 12 12"
                              aria-hidden="true"
                              className={`h-2.5 w-2.5 shrink-0 text-fg-muted transition-transform duration-(--dur-fast) ${isOpen ? "rotate-90" : ""}`}
                            >
                              <path
                                d="M4 2.5 7.5 6 4 9.5"
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="1.5"
                                strokeLinecap="round"
                                strokeLinejoin="round"
                              />
                            </svg>
                            <span className="text-dense font-medium text-fg-0">
                              {r.name}
                            </span>
                            {r.lib && (
                              <span className="rounded-sm border border-line-strong px-1 font-mono text-micro text-fg-muted">
                                lib
                              </span>
                            )}
                          </span>
                          <span className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 pl-[1.125rem]">
                            {r.path.length > 0 && (
                              <span className="font-mono text-label text-fg-muted">
                                {r.path.join(" › ")}
                              </span>
                            )}
                            {r.attack.map((a) => (
                              <span
                                key={`${a.id}${a.technique}`}
                                className="flex min-w-0 items-baseline gap-1.5 font-mono text-label"
                                title={`${a.tactic} › ${a.technique}`}
                              >
                                <span className="text-accent-text">
                                  {a.id || "ATT&CK"}
                                </span>
                                <span className="truncate text-fg-2">
                                  {a.technique}
                                </span>
                              </span>
                            ))}
                          </span>
                        </span>
                        <span className="tabular flex items-center gap-2 pt-px font-mono text-label text-fg-muted">
                          {r.scope && <span>{r.scope}</span>}
                          {r.matches > 0 && (
                            <span className="min-w-[2.5rem] text-right text-fg-2">
                              ×{r.matches}
                            </span>
                          )}
                        </span>
                      </button>
                      {isOpen && (
                        <div className="pkb-disclosure space-y-2.5 bg-bg-0 px-5 py-3 pl-[2.375rem] text-xs">
                          {r.description && (
                            <p className="max-w-prose text-fg-1">
                              {r.description}
                            </p>
                          )}
                          <dl className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-3 gap-y-1.5">
                            <dt className="text-fg-muted">Namespace</dt>
                            <dd className="font-mono text-fg-1">{r.ns}</dd>
                            {r.attack.length > 0 && (
                              <>
                                <dt className="text-fg-muted">ATT&amp;CK</dt>
                                <dd className="space-y-0.5 font-mono text-fg-1">
                                  {r.attack.map((a) => (
                                    <div key={`${a.id}${a.technique}`}>
                                      {a.tactic} › {a.technique}{" "}
                                      {a.id && (
                                        <span className="text-accent-text">
                                          [{a.id}]
                                        </span>
                                      )}
                                    </div>
                                  ))}
                                </dd>
                              </>
                            )}
                            {r.mbc.length > 0 && (
                              <>
                                <dt className="text-fg-muted">MBC</dt>
                                <dd className="space-y-0.5 font-mono text-fg-1">
                                  {r.mbc.map((m) => (
                                    <div key={m}>{m}</div>
                                  ))}
                                </dd>
                              </>
                            )}
                            {r.addrs.length > 0 && (
                              <>
                                <dt className="text-fg-muted">Matches</dt>
                                <dd className="tabular flex flex-wrap gap-x-3 gap-y-0.5 font-mono text-fg-1">
                                  {r.addrs.slice(0, 24).map((a) => (
                                    <span key={a} className="select-all">
                                      0x{a.toString(16)}
                                    </span>
                                  ))}
                                  {r.addrs.length > 24 && (
                                    <span className="text-fg-muted">
                                      +{r.addrs.length - 24} more
                                    </span>
                                  )}
                                </dd>
                              </>
                            )}
                          </dl>
                        </div>
                      )}
                    </li>
                  );
                })}
              </ul>
            </div>
          ))
        )}
      </div>
    </section>
  );
}
