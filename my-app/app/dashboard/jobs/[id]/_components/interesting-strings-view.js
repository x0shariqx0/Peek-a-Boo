"use client";

import { useMemo, useState } from "react";
import { VirtualList } from "./virtual-list";
import { CopyButton } from "./copy-button";

// Display order and labels; keys match strings_intel.CATEGORY_WEIGHT.
// "ips" is the pre-v2 key for ip_addresses and is folded into it.
const CATEGORIES = [
  ["urls", "URLs"],
  ["ip_addresses", "IPs"],
  ["domains", "Domains"],
  ["commands", "Commands"],
  ["registry_keys", "Registry"],
  ["file_paths", "Paths"],
  ["pdb_paths", "PDB"],
  ["suspicious_apis", "APIs"],
  ["user_agents", "User agents"],
  ["emails", "Emails"],
  ["encoded", "Encoded"],
  ["file_names", "Files"],
  ["guids", "GUIDs"],
];
const LABEL = Object.fromEntries(CATEGORIES);

const CAT_TONE = {
  urls: "text-tok-type",
  ip_addresses: "text-tok-type",
  domains: "text-tok-type",
  commands: "text-accent-text",
  registry_keys: "text-tok-global",
  file_paths: "text-tok-label",
  pdb_paths: "text-tok-label",
  suspicious_apis: "text-tok-keyword",
  user_agents: "text-tok-type",
  emails: "text-tok-string",
  encoded: "text-tok-number",
  file_names: "text-fg-2",
  guids: "text-fg-2",
};

const ROW = 34;

function hex(n) {
  return n == null ? "" : `0x${n.toString(16)}`;
}

/** Normalise v2 (ranked) and pre-v2 (interesting lists only) reports. */
function toRows(strings) {
  if (Array.isArray(strings?.ranked) && strings.ranked.length) return strings.ranked;
  const rows = [];
  for (const [cat, values] of Object.entries(strings?.interesting || {})) {
    const key = cat === "ips" ? "ip_addresses" : cat;
    for (const v of values || []) rows.push({ value: v, category: key, score: null, tags: [], offset: null, section: null });
  }
  return rows;
}

function Highlight({ text, query }) {
  if (!query) return text;
  const i = text.toLowerCase().indexOf(query.toLowerCase());
  if (i < 0) return text;
  return (
    <>
      {text.slice(0, i)}
      <mark className="rounded-[2px] bg-accent-weak px-px text-fg-0">{text.slice(i, i + query.length)}</mark>
      {text.slice(i + query.length)}
    </>
  );
}

/** Ranked indicators with category tabs, search, and the full string list. */
export function InterestingStringsView({ strings }) {
  const [tab, setTab] = useState("top");
  const [query, setQuery] = useState("");
  const [hideCommon, setHideCommon] = useState(true);

  const rows = useMemo(() => toRows(strings), [strings]);
  const ranked = Boolean(strings?.ranked?.length);
  const counts = useMemo(() => {
    const c = {};
    for (const r of rows) {
      if (hideCommon && r.tags?.includes("common")) continue;
      c[r.category] = (c[r.category] || 0) + 1;
    }
    return c;
  }, [rows, hideCommon]);

  const q = query.trim().toLowerCase();
  const visible = useMemo(() => {
    if (tab === "all") return (strings?.all || []).filter((s) => !q || s.toLowerCase().includes(q));
    return rows.filter(
      (r) =>
        (tab === "top" ? r.score == null || r.score >= 50 : r.category === tab) &&
        !(hideCommon && r.tags?.includes("common")) &&
        (!q || r.value.toLowerCase().includes(q))
    );
  }, [rows, strings, tab, q, hideCommon]);

  if (!strings) return null;
  const topCount = rows.filter((r) => (r.score == null || r.score >= 50) && !(hideCommon && r.tags?.includes("common"))).length;
  const tabs = [
    ["top", ranked ? "Top indicators" : "Indicators", topCount],
    ...CATEGORIES.filter(([k]) => counts[k]).map(([k, label]) => [k, label, counts[k]]),
    ["all", "All strings", strings.all?.length || 0],
  ];
  const stored = strings.all?.length || 0;
  const capped = stored > 0 && strings.total_count > stored;
  const extracted = (strings.ascii_count || 0) + (strings.wide_count || 0);
  const download = () => {
    const blob = new Blob([`${(strings.all || []).join("\n")}\n`], { type: "text/plain" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "strings.txt";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 0);
  };

  return (
    <section className="rounded-lg border border-line bg-bg-1" aria-labelledby="strings-title">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3">
        <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
          <h2 id="strings-title" className="text-base font-semibold">
            Strings &amp; indicators
          </h2>
          <span
            className="tabular font-mono text-xs text-fg-muted"
            title={`${strings.ascii_count?.toLocaleString()} ASCII and ${strings.wide_count?.toLocaleString()} UTF-16 occurrences, before duplicates were merged`}
          >
            {strings.total_count?.toLocaleString()} unique of {extracted.toLocaleString()} extracted
            {strings.noise_filtered ? ` · ${strings.noise_filtered.toLocaleString()} code-noise hidden` : ""}
          </span>
        </div>
        <div className="flex w-full min-w-0 items-center gap-3 sm:w-auto">
          {ranked && (
            <label className="inline-flex min-h-6 shrink-0 cursor-pointer items-center gap-1.5 text-xs text-fg-2 hover:text-fg-0">
              <input type="checkbox" checked={hideCommon} onChange={(e) => setHideCommon(e.target.checked)} />
              Hide runtime boilerplate
            </label>
          )}
          <label className="sr-only" htmlFor="strings-filter">
            Filter strings
          </label>
          <input
            id="strings-filter"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter…"
            spellCheck={false}
            className="min-w-0 flex-1 rounded-md border border-control sm:w-48 sm:flex-none bg-bg-0 px-2 py-1 font-mono text-xs text-fg-0 outline-none transition-colors duration-(--dur-fast) placeholder:text-fg-muted focus:border-accent focus:ring-2 focus:ring-[var(--accent-ring)]"
          />
        </div>
      </header>

      <div role="tablist" aria-label="String categories" className="pkb-scroll-fade flex gap-1 overflow-x-auto border-b border-line px-3 py-1.5 [scrollbar-width:none]">
        {tabs.map(([id, label, n]) => (
          <button
            key={id}
            role="tab"
            aria-selected={tab === id}
            onClick={() => setTab(id)}
            className={`pkb-press shrink-0 rounded-md px-2.5 py-1 text-xs transition-colors duration-(--dur-fast) ${
              tab === id ? "bg-accent-weak font-semibold text-fg-0" : "text-fg-2 hover:bg-bg-2 hover:text-fg-0"
            }`}
          >
            {label}
            <span className="tabular ml-1.5 font-mono text-label text-fg-muted">
              {id === "all" && capped ? `${n.toLocaleString()} of ${strings.total_count.toLocaleString()}` : n.toLocaleString()}
            </span>
          </button>
        ))}
      </div>

      {tab === "all" && stored > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line bg-bg-2 px-5 py-1.5 text-xs">
          <span className={capped ? "text-warn" : "text-fg-muted"}>
            {capped
              ? `Showing the first ${stored.toLocaleString()} of ${strings.total_count.toLocaleString()} unique strings, in file order. The triage report stores at most ${stored.toLocaleString()}; run strings on the sample for the rest.`
              : `All ${stored.toLocaleString()} unique strings, in file order.`}
          </span>
          <button type="button" onClick={download} className="pkb-press shrink-0 rounded-sm border border-line-strong bg-bg-1 px-2 py-0.5 text-fg-1 hover:bg-bg-hover hover:text-fg-0">
            Download {stored.toLocaleString()} as .txt
          </button>
        </div>
      )}
      {tab !== "all" && visible.length > 0 && (
        <div aria-hidden="true" className="flex items-center gap-3 border-b border-line bg-bg-2 px-5 py-1 text-label font-semibold uppercase tracking-label text-fg-muted">
          {ranked && <span className="w-7 shrink-0 text-right">score</span>}
          <span className="w-20 shrink-0">type</span>
          <span className="min-w-0 flex-1">value</span>
          <span className="hidden w-28 shrink-0 text-right md:block">location</span>
          <span className="w-12 shrink-0" />
        </div>
      )}
      {visible.length === 0 ? (
        <p className="px-5 py-8 text-center text-sm text-fg-muted">
          {q ? `Nothing matches “${query}”.` : "No indicators in this category."}
        </p>
      ) : tab === "all" ? (
        <VirtualList
          label="All extracted strings"
          count={visible.length}
          rowHeight={26}
          className="pkb-contain h-[420px] bg-bg-0 font-mono text-xs"
          renderRow={(i) => (
            <div key={i} role="listitem" className="pkb-row group flex items-center gap-3 px-5" style={{ height: 26 }}>
              <span className="min-w-0 flex-1 truncate text-fg-1" title={visible[i]}>
                <Highlight text={visible[i]} query={q} />
              </span>
              <CopyButton value={visible[i]} />
            </div>
          )}
        />
      ) : (
        <VirtualList
          label={`${tab === "top" ? "Top indicators" : LABEL[tab]} list`}
          count={visible.length}
          rowHeight={ROW}
          className="pkb-contain max-h-[480px] bg-bg-0"
          style={{ height: Math.min(480, visible.length * ROW) }}
          renderRow={(i) => {
            const r = visible[i];
            return (
              <div key={`${r.category}-${r.value}`} role="listitem" className="pkb-row group flex items-center gap-3 border-b border-line px-5" style={{ height: ROW }}>
                {r.score != null && (
                  <span className="tabular w-7 shrink-0 text-right font-mono text-label text-fg-muted" title={`Relevance ${r.score}/100`}>
                    {r.score}
                  </span>
                )}
                <span className={`w-20 shrink-0 truncate text-label font-semibold uppercase tracking-label ${CAT_TONE[r.category] || "text-fg-2"}`}>
                  {LABEL[r.category] || r.category}
                </span>
                <span className="min-w-0 flex-1 truncate font-mono text-xs text-fg-0" title={r.value}>
                  <Highlight text={r.value} query={q} />
                </span>
                <span className="hidden shrink-0 gap-1 lg:flex">
                  {(r.tags || []).map((t) => (
                    <span key={t} className="rounded-sm bg-bg-2 px-1.5 py-px font-mono text-micro text-fg-2">
                      {t.replace("_", " ")}
                    </span>
                  ))}
                  {r.dll && <span className="rounded-sm bg-bg-2 px-1.5 py-px font-mono text-micro text-fg-muted">{r.dll}</span>}
                </span>
                <span className="tabular hidden w-28 shrink-0 text-right font-mono text-label text-fg-muted md:block">
                  {r.section ? `${r.section} ` : ""}
                  {hex(r.offset)}
                </span>
                <CopyButton value={r.value} />
              </div>
            );
          }}
        />
      )}
    </section>
  );
}
