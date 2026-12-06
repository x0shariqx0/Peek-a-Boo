"use client";

import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import useSWR from "swr";
import { fetcher } from "@/lib/api/fetcher";
import { tokenizeIrLine } from "@/lib/lift/ir";
import { VirtualList } from "./virtual-list";

const ROW = 26;
const LINE = 19;
const PAGE = 2000;

const TOKEN_CLASS = {
  keyword: "text-tok-keyword",
  type: "text-tok-type",
  global: "text-tok-global",
  local: "text-tok-local",
  number: "text-tok-number",
  comment: "text-tok-comment italic",
  label: "text-tok-label",
  string: "text-tok-string",
  meta: "text-tok-comment",
  text: "",
};

/** Function names as LLVM spells them: control characters (the "\\01" mangling prefix) escaped, not rendered raw. */
function displayName(name) {
  return String(name).replace(/[\x00-\x1f]/g, (c) => `\\${c.charCodeAt(0).toString(16).padStart(2, "0")}`);
}

/** Lifter-generated bodies (runtime support, `.abi` wrappers), not functions of the sample. */
function isHelper(fn) {
  return fn.name.endsWith(".abi") || fn.name.startsWith("__pkb");
}

function badgesFor(fn) {
  const r = fn.report;
  const out = [];
  if (!r) {
    if (fn.name.endsWith(".abi")) out.push(["abi body", "bg-bg-2 text-fg-muted"]);
    else if (fn.name.startsWith("__pkb")) out.push(["runtime", "bg-bg-2 text-fg-muted"]);
    return out;
  }
  if (!r.has_signature) out.push(["no signature", "bg-err/15 text-err"]);
  if (r.guessed_arity_calls > 0) out.push(["guessed arity", "bg-warn/15 text-warn"]);
  if (r.raw_image_constants > 0) out.push(["raw image consts", "bg-warn/15 text-warn"]);
  if (r.unresolved_indirect_calls > 0) out.push(["unresolved indirect", "bg-warn/15 text-warn"]);
  return out;
}

const GLOBAL_NAME_RE = /^@"?(.*?)"?$/;
const LABEL_RE = /^([-\w$.]+):/;
const CALL_RE = /\b(?:call|invoke)\b[^@]*@("?)([-\w$.]+)\1/;

/** The first global on a line that names another lifted function (Enter follows it). */
function linkOnLine(text, names, current) {
  for (const t of tokenizeIrLine(text)) {
    if (t.kind !== "global") continue;
    const name = GLOBAL_NAME_RE.exec(t.text)?.[1];
    if (name && name !== current && names?.has(name)) return name;
  }
  return null;
}

function splitMatches(text, needle) {
  if (!needle) return [[text, false]];
  const out = [];
  const lower = text.toLowerCase();
  let i = 0;
  for (;;) {
    const j = lower.indexOf(needle, i);
    if (j < 0) break;
    if (j > i) out.push([text.slice(i, j), false]);
    out.push([text.slice(j, j + needle.length), true]);
    i = j + needle.length;
  }
  if (i < text.length) out.push([text.slice(i), false]);
  return out;
}

/**
 * One IR line as text nodes inside spans: no HTML parsing, no innerHTML.
 * Globals that name a lifted function are links (go to definition); find
 * matches are marked.
 */
function IrLine({ text, needle, names, onNavigate, current }) {
  const tokens = useMemo(() => tokenizeIrLine(text), [text]);
  return tokens.map((t, i) => {
    const parts = splitMatches(t.text, needle);
    const body = parts.map(([chunk, hit], k) =>
      hit ? (
        <mark key={k} className="rounded-[2px] bg-warn/30 text-fg-0">
          {chunk}
        </mark>
      ) : (
        chunk
      )
    );
    if (t.kind === "global" && onNavigate) {
      const name = GLOBAL_NAME_RE.exec(t.text)?.[1];
      if (name && name !== current && names?.has(name)) {
        return (
          <button
            key={i}
            type="button"
            tabIndex={-1}
            className={`${TOKEN_CLASS.global} cursor-pointer whitespace-pre underline decoration-current/35 underline-offset-2 transition-colors duration-(--dur-fast) hover:decoration-current`}
            title={`Go to ${displayName(name)} (Enter on the line)`}
            onClick={(e) => {
              e.stopPropagation();
              onNavigate(name);
            }}
          >
            {body}
          </button>
        );
      }
    }
    return (
      <span key={i} className={TOKEN_CLASS[t.kind]}>
        {body}
      </span>
    );
  });
}

function ToolButton({ label, onClick, disabled, children, active, compact = false }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      title={label}
      className={`pkb-press flex ${compact ? "h-full" : "h-6"} min-w-6 shrink-0 items-center justify-center whitespace-nowrap rounded px-1.5 text-xs disabled:opacity-35 ${
        active ? "bg-accent-weak text-fg-0" : "text-fg-2 hover:bg-bg-hover hover:text-fg-0"
      }`}
    >
      {children}
    </button>
  );
}

function IrViewer({ jobId, fn, names, onNavigate, history, onCallees }) {
  const [lines, setLines] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);
  const [find, setFind] = useState("");
  const [hit, setHit] = useState(0);
  const [pinned, setPinned] = useState(null);
  const [copied, setCopied] = useState(null);
  const listRef = useRef(null);
  const findRef = useRef(null);
  const loadingRef = useRef(false);
  const rootRef = useRef(null);
  const listId = useId().replace(/:/g, "");
  const [blockQuery, setBlockQuery] = useState("");

  const load = useCallback(
    async (offset, reset) => {
      if (!fn || loadingRef.current) return null;
      loadingRef.current = true;
      setLoading(true);
      try {
        const qs = new URLSearchParams({ fn, offset: String(offset), limit: String(PAGE) });
        const data = await fetcher(`/api/jobs/${jobId}/ir?${qs}`);
        const d = data.data || data;
        setMeta({ firstLine: d.firstLine, totalLines: d.totalLines });
        setLines((prev) => (reset ? d.lines : [...prev, ...d.lines]));
        setError(null);
        return d;
      } catch (err) {
        setError(err.message);
        return null;
      } finally {
        loadingRef.current = false;
        setLoading(false);
      }
    },
    [jobId, fn]
  );

  // A new function (or job) starts from an empty view. Reset while
  // rendering, not in the effect, so no stale frame is drawn.
  const viewKey = `${jobId}\u0000${fn}`;
  const [shownKey, setShownKey] = useState(viewKey);
  if (shownKey !== viewKey) {
    setShownKey(viewKey);
    setLines([]);
    setMeta(null);
    setPinned(null);
    setHit(0);
  }
  useEffect(() => {
    listRef.current?.resetScroll();
    // Starts the fetch for the new function; load() marks itself as loading.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    load(0, true);
  }, [load]);

  const complete = meta && lines.length >= meta.totalLines;
  const onNearEnd = useCallback(() => {
    if (meta && lines.length < meta.totalLines && !loadingRef.current) load(lines.length, false);
  }, [meta, lines.length, load]);

  // Find covers the whole function: pull the remaining pages while a query is set.
  const needle = find.trim().toLowerCase();
  useEffect(() => {
    if (needle && meta && !complete && !loadingRef.current) load(lines.length, false);
  }, [needle, meta, complete, lines.length, load]);

  const matches = useMemo(() => {
    if (!needle) return [];
    const out = [];
    lines.forEach((l, i) => {
      if (l.toLowerCase().includes(needle)) out.push(i);
    });
    return out;
  }, [lines, needle]);

  const blocks = useMemo(() => {
    const out = [];
    lines.forEach((l, i) => {
      const m = LABEL_RE.exec(l);
      if (m) out.push([m[1], i]);
    });
    return out;
  }, [lines]);

  useEffect(() => {
    if (!onCallees) return;
    const set = new Set();
    for (const l of lines) {
      const m = CALL_RE.exec(l);
      if (m) set.add(m[2]);
    }
    onCallees([...set]);
  }, [lines, onCallees]);

  const goToLine = (i) => {
    if (i == null) return;
    setPinned(i);
    listRef.current?.scrollToIndex(i);
  };
  const step = (dir) => {
    if (!matches.length) return;
    const next = (hit + dir + matches.length) % matches.length;
    setHit(next);
    goToLine(matches[next]);
  };

  const COPY_CAP = 50000;
  const copyAll = async () => {
    let all = lines;
    try {
      if (!complete && meta) {
        const qs = new URLSearchParams({ fn, offset: "0", limit: String(Math.min(meta.totalLines, COPY_CAP)) });
        const data = await fetcher(`/api/jobs/${jobId}/ir?${qs}`);
        all = (data.data || data).lines;
      }
      await navigator.clipboard.writeText(all.join("\n"));
      const cut = meta && meta.totalLines > all.length;
      setCopied(cut ? `copied first ${all.length.toLocaleString()} of ${meta.totalLines.toLocaleString()} lines; download clean.ll for the rest` : "copied");
      setTimeout(() => setCopied(null), cut ? 6000 : 1200);
    } catch {
      setCopied("copy failed: the clipboard is blocked or the IR did not load");
      setTimeout(() => setCopied(null), 4000);
    }
  };

  // Ctrl/Cmd+F opens the viewer's find and Alt+←/→ walk history anywhere in
  // the Lift tab while it is on screen, except while typing in another field.
  const historyRef = useRef(history);
  useEffect(() => {
    historyRef.current = history;
  });
  useEffect(() => {
    const onKey = (e) => {
      const root = rootRef.current;
      if (!root || root.offsetParent === null) return;
      const el = document.activeElement;
      const typing = el && el !== findRef.current && (el.tagName === "INPUT" || el.tagName === "TEXTAREA" || el.tagName === "SELECT" || el.isContentEditable);
      if ((e.ctrlKey || e.metaKey) && !e.altKey && e.key.toLowerCase() === "f") {
        if (typing) return;
        e.preventDefault();
        findRef.current?.focus();
        findRef.current?.select();
      } else if (e.altKey && !typing && (e.key === "ArrowLeft" || e.key === "ArrowRight")) {
        const h = historyRef.current;
        if (e.key === "ArrowLeft" && h?.canBack) {
          e.preventDefault();
          h.back();
        } else if (e.key === "ArrowRight" && h?.canForward) {
          e.preventDefault();
          h.forward();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // The pinned line doubles as a keyboard cursor in the code: arrows move it,
  // Enter follows the call on it, Escape clears it.
  const onCodeKey = (e) => {
    if (!lines.length || e.altKey || e.ctrlKey || e.metaKey) return;
    const page = 30;
    const at = pinned ?? -1;
    const to = {
      ArrowDown: at + 1,
      ArrowUp: at - 1,
      PageDown: at + page,
      PageUp: at - page,
      Home: 0,
      End: lines.length - 1,
    }[e.key];
    if (to != null) {
      e.preventDefault();
      goToLine(Math.min(lines.length - 1, Math.max(0, to)));
    } else if (e.key === "Enter" && pinned != null) {
      const target = linkOnLine(lines[pinned], names, fn);
      if (target) {
        e.preventDefault();
        onNavigate(target);
      }
    } else if (e.key === "Escape") setPinned(null);
  };

  if (!fn) return <p className="p-4 text-sm text-fg-muted">Select a function.</p>;
  if (error)
    return (
      <div role="alert" className="space-y-2 p-4 text-sm">
        <p className="text-err">
          The IR for <span className="font-mono">@{displayName(fn)}</span> could not be loaded.
        </p>
        <p className="break-words font-mono text-xs text-fg-muted">{error}</p>
        <div className="flex gap-2">
          <button type="button" onClick={() => load(0, true)} className="pkb-press rounded-sm border border-line-strong bg-bg-2 px-2 py-0.5 text-xs text-fg-0 hover:bg-bg-hover">
            Retry
          </button>
          {history?.canBack && (
            <button type="button" onClick={history.back} className="pkb-press rounded-sm border border-line-strong bg-bg-2 px-2 py-0.5 text-xs text-fg-0 hover:bg-bg-hover">
              Back
            </button>
          )}
        </div>
      </div>
    );

  const gutter = String((meta?.firstLine || 1) + (meta?.totalLines || 1)).length;
  const activeLine = matches.length ? matches[Math.min(hit, matches.length - 1)] : null;
  return (
    <div ref={rootRef} className="flex h-full min-h-0 flex-col">
      <div className="flex h-9 shrink-0 items-center gap-1.5 border-b border-line bg-bg-2 px-2 font-mono text-xs">
        <ToolButton label="Back (Alt+←)" onClick={history?.back} disabled={!history?.canBack}>
          ‹
        </ToolButton>
        <ToolButton label="Forward (Alt+→)" onClick={history?.forward} disabled={!history?.canForward}>
          ›
        </ToolButton>
        <span className="min-w-[4rem] flex-1 truncate px-1 text-tok-global" title={`@${displayName(fn)}${meta ? ` · ${meta.totalLines} lines · starts at clean.ll line ${meta.firstLine}` : ""}`}>
          @{displayName(fn)}
        </span>
        {blocks.length > 1 && (
          <>
            <input
              list={`${listId}-blocks`}
              value={blockQuery}
              onChange={(e) => {
                const v = e.target.value;
                setBlockQuery(v);
                const hitBlock = blocks.find(([label]) => label === v);
                if (hitBlock) {
                  goToLine(hitBlock[1]);
                  listRef.current?.focus();
                  setBlockQuery("");
                }
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  const v = blockQuery.trim().toLowerCase();
                  const hitBlock = blocks.find(([label]) => label.toLowerCase().startsWith(v));
                  if (v && hitBlock) {
                    e.preventDefault();
                    goToLine(hitBlock[1]);
                    listRef.current?.focus();
                    setBlockQuery("");
                  }
                } else if (e.key === "Escape") setBlockQuery("");
              }}
              placeholder={`${blocks.length.toLocaleString()} blocks`}
              aria-label={`Jump to basic block (${blocks.length} blocks, type a label)`}
              spellCheck={false}
              className="h-6 w-28 min-w-[5rem] shrink rounded border border-control bg-bg-0 px-1.5 text-label text-fg-0 outline-none placeholder:text-fg-muted focus:border-accent"
            />
            <datalist id={`${listId}-blocks`}>
              {blocks.map(([label, i]) => (
                <option key={`${label}-${i}`} value={label} />
              ))}
            </datalist>
          </>
        )}
        <div className="flex h-6 min-w-0 shrink items-center overflow-hidden rounded border border-line-strong bg-bg-0 focus-within:border-accent">
          <input
            ref={findRef}
            value={find}
            onChange={(e) => {
              setFind(e.target.value);
              setHit(0);
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                step(e.shiftKey ? -1 : 1);
              } else if (e.key === "Escape") setFind("");
            }}
            placeholder="Find (Ctrl+F)"
            aria-label="Find in function"
            spellCheck={false}
            className="h-full w-32 min-w-[4.5rem] shrink bg-transparent px-1.5 text-label text-fg-0 outline-none placeholder:text-fg-muted focus-visible:outline-none"
          />
          {needle && (
            <span className="tabular whitespace-nowrap pr-1 text-label text-fg-muted" aria-live="polite">
              {matches.length ? `${Math.min(hit, matches.length - 1) + 1} of ${matches.length}` : complete ? "no matches" : "searching…"}
            </span>
          )}
          <ToolButton compact label="Previous match (Shift+Enter)" onClick={() => step(-1)} disabled={!matches.length}>
            ↑
          </ToolButton>
          <ToolButton compact label="Next match (Enter)" onClick={() => step(1)} disabled={!matches.length}>
            ↓
          </ToolButton>
        </div>
        <ToolButton label={`Copy function IR (up to ${COPY_CAP.toLocaleString()} lines)`} onClick={copyAll} disabled={!lines.length}>
          <span key={copied ? "y" : "n"} className={copied ? `pkb-morph ${copied.startsWith("copy failed") ? "text-err" : copied === "copied" ? "text-ok" : "text-warn"}` : ""}>
            {copied === "copied" ? "copied" : copied?.startsWith("copy failed") ? "failed" : copied ? "copied (cut)" : "copy"}
          </span>
        </ToolButton>
        <span className="sr-only" aria-live="polite">
          {copied || ""}
        </span>
        {loading && <span className="shrink-0 pl-1 text-fg-muted">loading…</span>}
        <span className="tabular hidden shrink-0 pl-1 text-fg-muted min-[1800px]:inline">
          {meta ? `${meta.totalLines.toLocaleString()} lines · clean.ll:${meta.firstLine}` : ""}
        </span>
      </div>
      {copied && copied !== "copied" && (
        <p className={`shrink-0 border-b border-line px-3 py-1 font-mono text-label ${copied.startsWith("copy failed") ? "text-err" : "text-warn"}`}>{copied}</p>
      )}
      {!lines.length && loading && <p className="px-4 py-3 font-mono text-xs text-fg-muted">Loading IR…</p>}
      <VirtualList
        ref={listRef}
        label={`IR of ${displayName(fn)}. Arrow keys move the line cursor, Enter follows the call on it.`}
        tabIndex={0}
        onKeyDown={onCodeKey}
        count={lines.length}
        rowHeight={LINE}
        overscan={40}
        onNearEnd={onNearEnd}
        className="code-view pkb-contain min-h-0 flex-1 bg-bg-0 text-dense focus-visible:shadow-[inset_0_0_0_1px_var(--accent)]"
        renderRow={(i) => (
          <div
            key={i}
            role="listitem"
            className={`pkb-row flex whitespace-pre ${i === activeLine ? "bg-warn/10" : i === pinned ? "bg-accent-weak" : ""}`}
            style={{ height: LINE, lineHeight: `${LINE}px` }}
            aria-current={i === pinned ? "true" : undefined}
            onClick={() => {
              setPinned(i);
              listRef.current?.focus();
            }}
          >
            <span
              className="sticky left-0 cursor-pointer select-none border-r border-line bg-bg-0 pl-2 pr-3 text-right text-fg-faint hover:text-fg-1"
              style={{ minWidth: `${gutter + 2}ch` }}
              title="Pin this line (arrow keys move it)"
              onClick={(e) => {
                e.stopPropagation();
                setPinned((p) => (p === i ? null : i));
                listRef.current?.focus();
              }}
            >
              {(meta?.firstLine || 1) + i}
            </span>
            <span className="pl-3 pr-4">
              <IrLine text={lines[i]} needle={needle} names={names} onNavigate={onNavigate} current={fn} />
            </span>
          </div>
        )}
      />
    </div>
  );
}

function Details({ fn, report, reportState, onRetry, onSelect, names, callees = [], onHarness }) {
  if (!fn) return null;
  const r = fn.report;
  const rows = r
    ? [
        ["VA", r.va],
        ["signature", r.has_signature ? "recovered" : "none"],
        ["return", `${r.return} (${r.return_source})`],
        ["final params", r.final_params],
        ["register params", r.register_params],
        ["stack params", r.stack_params],
        ["xmm params", r.xmm_params],
        ["extra GPR params", r.extra_gpr_params],
        ["variadic", r.variadic ? "yes" : "no"],
        ["non-standard regs", r.non_standard_regs ? "yes" : "no"],
        ["unresolved indirect calls", r.unresolved_indirect_calls],
        ["guessed arity calls", r.guessed_arity_calls],
        ["speculative arg loads", r.speculative_arg_loads],
        ["raw image constants", r.raw_image_constants],
        ["code address constants", r.code_address_constants],
      ]
    : [];
  const abi = `${fn.name}.abi`;
  const base = fn.name.endsWith(".abi") ? fn.name.slice(0, -4) : null;
  return (
    <div className="pkb-contain min-h-0 flex-1 overflow-auto bg-bg-1 px-4 py-3 text-xs">
      <h2 className="mb-2 break-all font-mono text-dense font-medium text-tok-global">{displayName(fn.name)}</h2>
      {badgesFor(fn).length > 0 && (
        <div className="mb-3 flex flex-wrap gap-1">
          {badgesFor(fn).map(([b, cls]) => (
            <span key={b} className={`rounded-sm px-1.5 py-0.5 text-label ${cls}`}>
              {b}
            </span>
          ))}
        </div>
      )}
      {reportState === "loading" && <p className="mb-3 text-fg-muted">Loading the lift report…</p>}
      {reportState === "error" && (
        <div role="alert" className="mb-3 border border-err/40 bg-err/10 px-2 py-1.5 text-fg-1">
          <p>The lift report could not be loaded, so signatures and per-function counts are missing.</p>
          <button type="button" onClick={onRetry} className="pkb-press mt-1.5 rounded-sm border border-line-strong bg-bg-2 px-2 py-0.5 text-fg-0 hover:bg-bg-hover">
            Retry
          </button>
        </div>
      )}
      {reportState === "ready" && !r && (
        <p className="mb-3 text-fg-muted">{isHelper(fn) ? "Lifter helper: not a function of the sample, so it has no report entry." : "Not listed in the lift report."}</p>
      )}
      <dl className="space-y-1">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-3 border-b border-line pb-1 last:border-b-0">
            <dt className="text-fg-muted">{k}</dt>
            <dd className={`tabular min-w-0 break-all text-right font-mono ${typeof v === "number" && v > 0 && /unresolved|guessed|raw/.test(k) ? "text-warn" : ""}`}>
              {String(v ?? "–")}
            </dd>
          </div>
        ))}
      </dl>
      {r?.state_fallback?.length > 0 && (
        <div className="mt-3">
          <div className="mb-1 text-label font-semibold uppercase tracking-label text-fg-muted">Signature sources / fallbacks</div>
          <ul className="space-y-0.5 break-all font-mono text-fg-1">
            {r.state_fallback.map((s) => (
              <li key={s}>· {s}</li>
            ))}
          </ul>
        </div>
      )}
      {onHarness && r && /^sub_[0-9a-f]+_native$/.test(fn.name) && (
        <button
          type="button"
          onClick={() => onHarness(fn.name)}
          className="pkb-press mt-3 w-full rounded-md border border-line-strong bg-bg-2 px-2 py-1.5 text-left text-fg-0 hover:bg-bg-hover"
          title="Open the Harness tab with this function selected"
        >
          Call in the harness →
          <span className="block text-label text-fg-muted">typed arguments, build and run commands</span>
        </button>
      )}
      <div className="mt-3 flex flex-wrap gap-2">
        {names.has(abi) && (
          <button onClick={() => onSelect(abi)} className="pkb-press max-w-full truncate rounded-md border border-line-strong bg-bg-2 px-2 py-1 text-left font-mono text-fg-1 hover:bg-bg-hover hover:text-fg-0">
            → {displayName(abi)}
          </button>
        )}
        {base && names.has(base) && (
          <button onClick={() => onSelect(base)} className="pkb-press max-w-full truncate rounded-md border border-line-strong bg-bg-2 px-2 py-1 text-left font-mono text-fg-1 hover:bg-bg-hover hover:text-fg-0">
            → {displayName(base)}
          </button>
        )}
      </div>
      {callees.length > 0 && (
        <div className="mt-4 border-t border-line pt-3">
          <div className="mb-1.5 flex items-center justify-between text-label font-semibold uppercase tracking-label text-fg-muted">
            <span>Calls</span>
            <span className="tabular font-mono">{callees.length}</span>
          </div>
          <ul className="space-y-0.5 font-mono">
            {callees.map((c) => (
              <li key={c} className="min-w-0">
                {names.has(c) ? (
                  <button
                    type="button"
                    onClick={() => onSelect(c)}
                    className="block w-full truncate rounded px-1 py-0.5 text-left text-tok-global transition-colors duration-(--dur-fast) hover:bg-bg-hover"
                    title={`Go to ${displayName(c)}`}
                  >
                    {displayName(c)}
                  </button>
                ) : (
                  <span className="block truncate px-1 py-0.5 text-fg-muted" title={`${c} (external)`}>
                    {c}
                  </span>
                )}
              </li>
            ))}
          </ul>
        </div>
      )}
      {report && (report.unnamed_externals?.length > 0 || report.unsupported_instructions?.length > 0) && (
        <div className="mt-4 border-t border-line pt-3 text-fg-muted">
          <div>unnamed externals: {report.unnamed_externals.length}</div>
          <div>unsupported instructions: {report.unsupported_instructions.length}</div>
        </div>
      )}
    </div>
  );
}

/** The Lift tab: function sidebar, IR viewer, details pane. */
export function LiftWorkspace({ jobId, lift, onHarness = null }) {
  const { data: indexData, error: indexError } = useSWR(lift.hasIr ? `/api/jobs/${jobId}/ir` : null, fetcher, {
    revalidateOnFocus: false,
  });
  const {
    data: reportData,
    error: reportError,
    isLoading: reportLoading,
    mutate: retryReport,
  } = useSWR(`/api/jobs/${jobId}/lift/report`, fetcher, { revalidateOnFocus: false });
  const report = reportData?.report || reportData?.data?.report || null;
  const reportState = report ? "ready" : reportError ? "error" : reportLoading ? "loading" : "ready";

  const functions = useMemo(() => {
    const idx = indexData?.functions || indexData?.data?.functions || [];
    const byName = new Map((report?.functions || []).map((f) => [f.name, f]));
    return idx.map((f) => ({ ...f, report: byName.get(f.name) || null }));
  }, [indexData, report]);
  const names = useMemo(() => new Set(functions.map((f) => f.name)), [functions]);

  const [query, setQuery] = useState("");
  const [onlyFlagged, setOnlyFlagged] = useState(false);
  // Lifter helpers (runtime, .abi bodies) stay out of the list until asked for.
  const [showHelpers, setShowHelpers] = useState(false);
  const rootName = lift.root?.va ? `sub_${lift.root.va.replace(/^0x/, "")}_native` : null;
  // The root is the lift entry; let analysts find it by the names they know it by.
  const rootAlias = lift.root?.strategy ? `${lift.root.strategy} entry root` : "entry root";
  // With the report loaded, anything it does not list is lifter-generated
  // (runtime, .abi bodies, aliases); before that, fall back to the names.
  const helperOf = useCallback((f) => (report ? !f.report : isHelper(f)), [report]);
  const helperCount = useMemo(() => functions.filter(helperOf).length, [functions, helperOf]);
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return functions.filter(
      (f) =>
        (showHelpers || !helperOf(f)) &&
        (!q || f.name.toLowerCase().includes(q) || f.report?.va?.includes(q) || (f.name === rootName && rootAlias.toLowerCase().includes(q))) &&
        (!onlyFlagged || badgesFor(f).some(([, c]) => !c.includes("fg-muted")))
    );
  }, [functions, query, onlyFlagged, showHelpers, rootName, rootAlias, helperOf]);

  const [selected, setSelected] = useState(null);
  const current = selected ?? (rootName && names.has(rootName) ? rootName : functions[0]?.name ?? null);
  const currentFn = functions.find((f) => f.name === current) || null;

  // Navigation history (links in the IR, the callee list, the sidebar).
  const [hist, setHist] = useState({ stack: [], i: -1 });
  const [callees, setCallees] = useState([]);

  const [pane, setPane] = useState("ir");
  const searchRef = useRef(null);
  const listRef = useRef(null);

  // "/" focuses the function search.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey) return;
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT") return;
      e.preventDefault();
      setPane("functions");
      searchRef.current?.focus();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const go = (name) => {
    if (!name || !names.has(name)) return;
    setSelected(name);
    setPane("ir");
    setHist((h) => {
      const base = h.i >= 0 && h.stack[h.i] === current ? h.stack.slice(0, h.i + 1) : current ? [...h.stack.slice(0, h.i + 1), current] : [];
      if (base.at(-1) === name) return { stack: base, i: base.length - 1 };
      const stack = [...base, name].slice(-100);
      return { stack, i: stack.length - 1 };
    });
    const idx = filtered.findIndex((f) => f.name === name);
    if (idx >= 0) listRef.current?.scrollToIndex(idx);
  };
  const walk = (dir) => {
    const i = hist.i + dir;
    if (i < 0 || i >= hist.stack.length) return;
    setHist({ ...hist, i });
    setSelected(hist.stack[i]);
  };
  const history = {
    canBack: hist.i > 0,
    canForward: hist.i >= 0 && hist.i < hist.stack.length - 1,
    back: () => walk(-1),
    forward: () => walk(1),
  };

  const move = (delta) => {
    if (!filtered.length) return;
    const i = Math.max(0, filtered.findIndex((f) => f.name === current));
    const next = Math.min(filtered.length - 1, Math.max(0, i + delta));
    setSelected(filtered[next].name);
    listRef.current?.scrollToIndex(next);
  };
  const onListKey = (e) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      move(1);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      move(-1);
    } else if (e.key === "Enter") {
      setPane("ir");
    }
  };

  if (!lift.hasIr) {
    return <p className="text-sm text-fg-muted">The IR is not available for this lift.</p>;
  }
  if (indexError) return <p className="text-sm text-err">Failed to load the IR index: {indexError.message}</p>;

  const paneClass = (id) => `${pane === id ? "flex" : "hidden"} lg:flex min-h-0 flex-col`;

  return (
    <div className="pkb-reveal flex h-[calc(100vh-13rem)] min-h-[520px] flex-col overflow-hidden rounded-lg border border-line bg-bg-1">
      {/* Below 1024 px the panes collapse into tabs. */}
      <div role="tablist" aria-label="Lift panes" className="flex border-b border-line bg-bg-2 lg:hidden">
        {[
          ["functions", "Functions"],
          ["ir", "IR"],
          ["details", "Details"],
        ].map(([id, label]) => (
          <button
            key={id}
            role="tab"
            aria-selected={pane === id}
            onClick={() => setPane(id)}
            className={`-mb-px flex-1 border-b-2 px-3 py-2 text-dense transition-colors duration-(--dur-fast) ${pane === id ? "border-accent font-semibold text-fg-0" : "border-transparent text-fg-muted hover:text-fg-0"}`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="grid min-h-0 flex-1 lg:grid-cols-[240px_minmax(0,1fr)_240px] 2xl:grid-cols-[300px_minmax(0,1fr)_280px]">
        {/* Function sidebar */}
        <div className={`${paneClass("functions")} border-line lg:border-r`}>
          <div className="space-y-2 border-b border-line bg-bg-2 p-2">
            <label className="sr-only" htmlFor="fn-search">
              Search functions
            </label>
            <input
              id="fn-search"
              ref={searchRef}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "ArrowDown" || e.key === "Enter") {
                  e.preventDefault();
                  listRef.current?.focus();
                  if (e.key === "Enter" && filtered[0]) go(filtered[0].name);
                }
              }}
              placeholder="Search name, VA or main"
              title="Search functions (press / from anywhere in the Lift tab)"
              spellCheck={false}
              className="w-full rounded-md border border-control bg-bg-0 px-2 py-1 font-mono text-xs text-fg-0 outline-none transition-colors duration-(--dur-fast) placeholder:text-fg-muted focus:border-accent focus:ring-2 focus:ring-[var(--accent-ring)]"
            />
            <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 whitespace-nowrap text-label text-fg-muted">
              <span className="tabular font-mono" title={`Showing ${filtered.length} of ${functions.length}: ${functions.length - helperCount} functions of the sample, ${helperCount} lifter helpers (runtime, .abi)`}>
                {filtered.length === functions.length ? functions.length : `${filtered.length} of ${functions.length}`}
              </span>
              <span className="flex items-center gap-2">
                {helperCount > 0 && (
                  <label className="inline-flex cursor-pointer items-center gap-1.5 hover:text-fg-0">
                    <input type="checkbox" checked={showHelpers} onChange={(e) => setShowHelpers(e.target.checked)} />
                    helpers <span className="tabular font-mono">{helperCount}</span>
                  </label>
                )}
                <label className="inline-flex cursor-pointer items-center gap-1.5 hover:text-fg-0">
                  <input type="checkbox" checked={onlyFlagged} onChange={(e) => setOnlyFlagged(e.target.checked)} />
                  flagged
                </label>
              </span>
            </div>
          </div>
          <VirtualList
            ref={listRef}
            label="Functions (arrow keys to move)"
            tabIndex={0}
            onKeyDown={onListKey}
            count={filtered.length}
            rowHeight={ROW}
            className="pkb-contain min-h-0 flex-1 bg-bg-1 focus-visible:shadow-[inset_0_0_0_1px_var(--accent)]"
            renderRow={(i) => {
              const f = filtered[i];
              const active = f.name === current;
              const badges = badgesFor(f);
              return (
                <div
                  key={f.name}
                  role="listitem"
                  aria-current={active ? "true" : undefined}
                  onClick={() => {
                    go(f.name);
                  }}
                  title={displayName(f.name)}
                  className={`flex cursor-pointer items-center gap-2 px-2 font-mono text-label ${
                    active ? "bg-accent-weak font-medium text-fg-0" : "text-fg-1 hover:bg-bg-hover hover:text-fg-0"
                  }`}
                  style={{ height: ROW }}
                >
                  <span className="min-w-0 flex-1 truncate">{displayName(f.name)}</span>
                  {f.name === rootName && <span className="shrink-0 rounded-sm border border-line-strong px-1 text-micro leading-4 text-fg-1">root</span>}
                  {f.report && (
                    <span
                      className="tabular shrink-0 text-label text-fg-muted"
                      title={`${f.report.final_params} parameter${f.report.final_params === 1 ? "" : "s"}, returns ${f.report.return}`}
                    >
                      <span aria-hidden="true">
                        {f.report.final_params}p·{f.report.return === "void" ? "v" : f.report.return?.[0]}
                      </span>
                      <span className="sr-only">
                        {f.report.final_params} parameters, returns {f.report.return}
                      </span>
                    </span>
                  )}
                  {badges.slice(0, 1).map(([b, cls]) => (
                    <span key={b} className={`shrink-0 rounded-sm px-1 text-micro leading-4 ${cls}`}>
                      {b}
                    </span>
                  ))}
                  {badges.length > 1 && <span className="tabular shrink-0 text-micro text-fg-muted">+{badges.length - 1}</span>}
                </div>
              );
            }}
          />
        </div>

        {/* IR viewer */}
        <div className={paneClass("ir")}>
          <IrViewer jobId={jobId} fn={current} names={names} onNavigate={go} history={history} onCallees={setCallees} />
        </div>

        {/* Details */}
        <div className={`${paneClass("details")} border-line lg:border-l`}>
          <div className="flex h-8 shrink-0 items-center justify-between gap-3 border-b border-line bg-bg-2 px-3 text-label font-semibold uppercase tracking-label text-fg-muted">Details</div>
          <Details fn={currentFn} report={report} reportState={reportState} onRetry={() => retryReport()} names={names} onSelect={go} callees={callees} onHarness={onHarness} />
        </div>
      </div>

      {/* Status bar */}
      <div className="@container tabular flex h-7 shrink-0 items-center gap-4 overflow-hidden whitespace-nowrap border-t border-line bg-bg-2 px-3 font-mono text-label text-fg-muted">
        <span>
          {functions.length - helperCount} functions · {helperCount} helpers
        </span>
        <span className={reportState === "error" ? "text-err" : undefined}>
          {reportState === "error" ? "report unavailable" : reportState === "loading" ? "report loading" : `${report?.function_count ?? 0} in report`}
        </span>
        <span>{(indexData?.totalLines || indexData?.data?.totalLines || 0).toLocaleString()} lines</span>
        {/* Hints drop whole, least-used first, as the bar narrows (never cut mid-word);
            the title always carries the full list. */}
        <span className="ml-auto hidden min-w-0 @xl:inline" title="/ search functions · ↑↓ move (list or code line) · Enter follow the call on the line · Ctrl+F find in function · Alt+←/→ back and forward">
          <kbd className="rounded-sm border border-line-strong px-1">/</kbd> search
          <span className="hidden @5xl:inline"> · <kbd className="rounded-sm border border-line-strong px-1">↑↓</kbd> move</span>
          <span className="hidden @3xl:inline"> · <kbd className="rounded-sm border border-line-strong px-1">Enter</kbd> follow call</span>
          <span> · <kbd className="rounded-sm border border-line-strong px-1">Ctrl+F</kbd> find</span>
          <span className="hidden @4xl:inline"> · <kbd className="rounded-sm border border-line-strong px-1">Alt+←/→</kbd> history</span>
        </span>
      </div>
    </div>
  );
}
