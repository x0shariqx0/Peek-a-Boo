"use client";

import { useMemo, useState } from "react";
import useSWR from "swr";
import { fetcher } from "@/lib/api/fetcher";
import {
  ARG_KINDS,
  EDGE_VALUES,
  PLACEHOLDER_HELP,
  buildLines,
  defaultArg,
  defaultHarness,
  diffLine,
  harnessById,
  kindsForSlot,
  kitFileName,
  noteLabel,
  parseProgramArgs,
  placeholdersIn,
  prototypeText,
  runLine,
  slotsOf,
  stepText,
  toToken,
  validateArg,
} from "@/lib/lift/harness";

const HARNESS_LABEL = {
  main: ["Main harness", "Runs the lifted program from its main, with your program arguments."],
  entry: ["PE entry", "Links the lifted entry point (CRT start-up included) as the program entry. Experimental."],
  funcs: ["Function harness", "Calls one lifted function with typed arguments and prints its result."],
  dll: ["DLL harness", "Loads the lifted DLL and calls one export; can compare it with the original DLL."],
};

const ENTRY_KIND = {
  main: "main(argc, argv, envp)",
  wmain: "wmain (wide argv)",
  winmain: "WinMain (GUI)",
  wwinmain: "wWinMain (GUI, wide)",
  dll: "DLL (DllMain entry)",
  entry: "PE entry point",
  none: "no root (all functions)",
};

const btn =
  "pkb-press rounded-md border border-line-strong bg-bg-2 px-2.5 py-1 text-xs text-fg-0 hover:bg-bg-hover disabled:opacity-40";
const field =
  "rounded-md border border-control bg-bg-0 px-2 py-1 font-mono text-xs text-fg-0 outline-none transition-colors duration-(--dur-fast) placeholder:text-fg-muted focus:border-accent focus:ring-2 focus:ring-[var(--accent-ring)]";

function CodeBlock({ lines, label }) {
  const [copied, setCopied] = useState(null);
  const text = lines.filter(Boolean).join("\n");
  if (!text) return null;
  return (
    <div className="group relative overflow-hidden rounded-md border border-line bg-bg-0">
      <pre className="code-view px-3 py-2.5 pr-20 text-dense leading-relaxed text-fg-0">
        {lines.filter(Boolean).map((l, i) => (
          // Long commands wrap with a hanging indent instead of running under the copy button.
          <div key={i} className="whitespace-pre-wrap break-all pl-[2ch] -indent-[2ch]">
            <span aria-hidden="true" className="select-none text-fg-faint">
              {"› "}
            </span>
            {l}
          </div>
        ))}
      </pre>
      <button
        type="button"
        aria-label={`Copy ${label}`}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            setCopied("ok");
          } catch {
            setCopied("fail");
          }
          setTimeout(() => setCopied(null), 1400);
        }}
        className="pkb-press absolute right-2 top-2 rounded-sm border border-line-strong bg-bg-2 px-2 py-0.5 text-label text-fg-1 hover:bg-bg-hover hover:text-fg-0"
      >
        <span key={copied || "n"} className={copied === "ok" ? "pkb-morph text-ok" : copied === "fail" ? "text-err" : ""}>
          {copied === "ok" ? "Copied" : copied === "fail" ? "Blocked" : "Copy"}
        </span>
      </button>
    </div>
  );
}

function Step({ n, title, hint, children }) {
  return (
    <section className="relative border-l border-line pb-6 pl-6 last:pb-0" aria-labelledby={`hstep-${n}`}>
      <span
        aria-hidden="true"
        className="tabular absolute -left-[0.8125rem] top-0 flex h-[1.625rem] w-[1.625rem] items-center justify-center rounded-full border border-line-strong bg-bg-1 font-mono text-label text-fg-1"
      >
        {n}
      </span>
      <h3 id={`hstep-${n}`} className="text-body font-semibold leading-[1.625rem] text-fg-0">
        {title}
      </h3>
      {hint && <p className="mb-3 mt-0.5 max-w-[70ch] text-dense text-fg-muted">{hint}</p>}
      <div className={hint ? "" : "mt-3"}>{children}</div>
    </section>
  );
}

function Segmented({ label, options, value, onChange }) {
  return (
    <div role="radiogroup" aria-label={label} className="inline-flex rounded-md border border-line-strong bg-bg-0 p-0.5">
      {options.map(([id, text]) => (
        <button
          key={id}
          type="button"
          role="radio"
          aria-checked={value === id}
          onClick={() => onChange(id)}
          className={`rounded-sm px-2.5 py-1 text-xs transition-colors duration-(--dur-fast) ${
            value === id ? "bg-accent-weak font-medium text-fg-0" : "text-fg-muted hover:text-fg-0"
          }`}
        >
          {text}
        </button>
      ))}
    </div>
  );
}

function Notes({ notes }) {
  if (!notes?.length) return null;
  return (
    <ul className="flex flex-wrap gap-1" aria-label="Cautions from the lift report">
      {notes.map((n) => (
        <li key={n} className="rounded-sm bg-warn/15 px-1.5 py-0.5 text-label text-warn">
          {noteLabel(n)}
        </li>
      ))}
    </ul>
  );
}

function FunctionPicker({ functions, value, onChange, rootSymbol }) {
  const [q, setQ] = useState("");
  const list = useMemo(() => {
    const needle = q.trim().toLowerCase();
    const hits = needle ? functions.filter((f) => f.symbol.includes(needle) || f.va.includes(needle)) : functions;
    return hits.slice(0, 200);
  }, [functions, q]);
  return (
    <div className="overflow-hidden rounded-md border border-line bg-bg-0">
      <div className="flex items-center gap-2 border-b border-line bg-bg-2 px-2 py-1.5">
        <label htmlFor="harness-fn-search" className="sr-only">
          Search lifted functions
        </label>
        <input
          id="harness-fn-search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search symbol or VA"
          spellCheck={false}
          className={`${field} w-full max-w-xs py-0.5`}
        />
        <span className="tabular ml-auto whitespace-nowrap font-mono text-label text-fg-muted">
          {list.length < functions.length ? `${list.length} of ${functions.length}` : functions.length} callable
        </span>
      </div>
      <ul role="listbox" aria-label="Lifted functions" className="max-h-56 overflow-y-auto py-0.5">
        {list.map((f) => {
          const active = f.symbol === value;
          return (
            <li key={f.symbol} role="option" aria-selected={active}>
              <button
                type="button"
                onClick={() => onChange(f.symbol)}
                className={`flex w-full items-center gap-2 px-2.5 py-1 text-left font-mono text-label ${
                  active ? "bg-accent-weak text-fg-0" : "text-fg-1 hover:bg-bg-hover hover:text-fg-0"
                }`}
              >
                <span className="min-w-0 flex-1 truncate">{f.symbol}</span>
                {f.symbol === rootSymbol && (
                  <span className="shrink-0 rounded-sm border border-line-strong px-1 text-micro leading-4">root</span>
                )}
                <span className="tabular shrink-0 text-fg-muted">
                  {slotsOf(f).length}p · {f.signature?.ret}
                </span>
                {f.notes?.length > 0 && (
                  <span className="shrink-0 text-warn" title={f.notes.map(noteLabel).join(", ")}>
                    !<span className="sr-only"> has cautions</span>
                  </span>
                )}
              </button>
            </li>
          );
        })}
        {!list.length && <li className="px-2.5 py-2 text-xs text-fg-muted">No function matches.</li>}
      </ul>
    </div>
  );
}

function ArgsEditor({ slots, args, onChange }) {
  if (!slots.length) return <p className="text-dense text-fg-muted">This function takes no arguments.</p>;
  const set = (i, patch) => onChange(args.map((a, k) => (k === i ? { ...a, ...patch } : a)));
  return (
    <div className="overflow-x-auto rounded-md border border-line">
      <table className="w-full text-xs">
        <thead>
          <tr className="border-b border-line bg-bg-2 text-left text-label uppercase tracking-label text-fg-muted">
            <th className="px-2.5 py-1.5 font-semibold">#</th>
            <th className="px-2.5 py-1.5 font-semibold">Slot</th>
            <th className="px-2.5 py-1.5 font-semibold">Kind</th>
            <th className="px-2.5 py-1.5 font-semibold">Value</th>
            <th className="px-2.5 py-1.5 font-semibold">Token</th>
          </tr>
        </thead>
        <tbody>
          {slots.map((slot, i) => {
            const a = args[i];
            const err = validateArg(a.kind, a.value, slot);
            const noValue = a.kind === "null";
            const intKind = /^[iu]\d+$/.test(a.kind);
            return (
              <tr key={i} className="border-b border-line align-top last:border-b-0">
                <td className="tabular px-2.5 py-1.5 font-mono text-fg-muted">{i}</td>
                <td className="px-2.5 py-1.5 font-mono text-fg-1" title={slot === "i64" ? "64-bit GPR or stack slot" : undefined}>
                  {slot}
                </td>
                <td className="px-2.5 py-1.5">
                  <label className="sr-only" htmlFor={`arg-kind-${i}`}>
                    Kind of argument {i}
                  </label>
                  <select
                    id={`arg-kind-${i}`}
                    value={a.kind}
                    onChange={(e) => set(i, { kind: e.target.value, value: e.target.value === "null" ? "" : a.value })}
                    className={`${field} py-0.5`}
                    title={ARG_KINDS[a.kind]?.help}
                  >
                    {kindsForSlot(slot).map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                </td>
                <td className="px-2.5 py-1.5">
                  {!noValue && (
                    <div className="flex items-center gap-1">
                      <label className="sr-only" htmlFor={`arg-val-${i}`}>
                        Value of argument {i}
                      </label>
                      <input
                        id={`arg-val-${i}`}
                        value={a.value}
                        onChange={(e) => set(i, { value: e.target.value })}
                        spellCheck={false}
                        aria-invalid={err ? "true" : undefined}
                        aria-describedby={err ? `arg-err-${i}` : undefined}
                        placeholder={a.kind === "buf" ? "64 or 64:ff" : a.kind === "str" || a.kind === "wstr" ? "text" : "0"}
                        className={`${field} w-40 py-0.5 ${err ? "border-err" : ""}`}
                      />
                      {intKind && (
                        <>
                          <label className="sr-only" htmlFor={`arg-edge-${i}`}>
                            Edge value for argument {i}
                          </label>
                          <select
                            id={`arg-edge-${i}`}
                            value=""
                            onChange={(e) => e.target.value && set(i, { value: e.target.value })}
                            className={`${field} w-[4.5rem] py-0.5 text-fg-muted`}
                            title="Edge values"
                          >
                            <option value="">edge…</option>
                            {EDGE_VALUES.map((v) => (
                              <option key={v} value={v}>
                                {v}
                              </option>
                            ))}
                          </select>
                        </>
                      )}
                    </div>
                  )}
                  {err && (
                    <p id={`arg-err-${i}`} className="mt-0.5 text-label text-err">
                      {err}
                    </p>
                  )}
                </td>
                <td className="max-w-[14rem] truncate px-2.5 py-1.5 font-mono text-fg-muted" title={err ? "" : safeToken(a, slot)}>
                  {err ? "–" : safeToken(a, slot)}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function safeToken(a, slot) {
  try {
    return toToken(a.kind, a.value, slot);
  } catch {
    return null;
  }
}

function evidenceText(list) {
  if (!list?.length) return "no CRT DLL imported";
  return list.length > 2 ? `${list.slice(0, 2).join(", ")} +${list.length - 2} more` : list.join(", ");
}

function generatorText(g) {
  if (!g?.name) return "–";
  return g.version != null ? `${g.name} v${g.version}` : g.name;
}

function Facts({ build, jobId, kitFile, kitArtifact }) {
  const f = build.facts;
  const rows = [
    ["CRT profile", f.crt_profile, evidenceText(f.crt_profile_evidence)],
    ["Entry", ENTRY_KIND[f.entry_kind] || f.entry_kind, f.entry_symbol || f.entry_kind_source],
    ["Subsystem", f.subsystem, f.dynamic_base ? "ASLR" : "fixed base"],
    ["Image base", f.image_base, f.has_relocations ? "has relocations" : "no relocations"],
    ["CRT start-up", f.crt_startup || "–", f.crt_startup_reason || null],
    ["Callable", `${f.functions.length} functions`, f.skipped_functions?.length ? `${f.skipped_functions.length} left out` : null],
    ["Generator", generatorText(build.generator), build.tool?.lifter_commit ? `lifter ${String(build.tool.lifter_commit).slice(0, 9)}` : null],
  ];
  // Files of the zip: kit/ holds build.kit.files (plus a DLL's exports.def, which the
  // engine copies in for the link step); build.json's "../" inputs sit beside kit/.
  const kitFiles = [...(build.kit?.files || [])];
  if (f.is_dll && build.inputs?.def && !kitFiles.includes("exports.def")) kitFiles.push("exports.def");
  const beside = ["ll", "report", "def"]
    .map((k) => build.inputs?.[k])
    .filter((v) => typeof v === "string" && /^\.\.\/[^/\\]+$/.test(v))
    .map((v) => v.slice(3))
    // A clean.ll over the engine's size cap is left out (build.json warns about it).
    .filter((n) => n !== "clean.ll" || !(build.warnings || []).some((w) => w.startsWith("clean.ll (") && w.includes("not in the zip")));
  const dlls = f.imported_dlls || [];
  return (
    <aside className="space-y-4">
      <div className="rounded-lg border border-line bg-bg-1 p-4">
        <h3 className="text-label font-semibold uppercase tracking-label text-fg-muted">What the kit was built from</h3>
        <dl className="mt-2 space-y-2 text-dense">
          {rows.map(([k, v, sub]) => (
            <div key={k} className="grid grid-cols-[6.5rem_minmax(0,1fr)] gap-x-3">
              <dt className="text-fg-muted">{k}</dt>
              <dd className="min-w-0">
                <span className="break-all font-mono text-fg-0">{v}</span>
                {sub && <span className="block break-all font-mono text-label text-fg-muted">{sub}</span>}
              </dd>
            </div>
          ))}
        </dl>
        {dlls.length > 0 && (
          <details className="mt-3 border-t border-line pt-2 text-dense">
            <summary className="cursor-pointer select-none text-fg-1 hover:text-fg-0">
              Imported DLLs <span className="tabular font-mono text-fg-muted">{dlls.length}</span>
            </summary>
            <ul className="mt-1.5 space-y-0.5 font-mono text-label">
              {dlls.map((d) => (
                <li key={d.name} className="flex justify-between gap-2">
                  <span className="truncate text-fg-1">{d.name}</span>
                  <span className="tabular shrink-0 text-fg-muted">
                    {d.functions}
                    {d.delay ? " delay" : ""}
                  </span>
                </li>
              ))}
            </ul>
          </details>
        )}
        {f.linker_options?.length > 0 && (
          <div className="mt-3 border-t border-line pt-2 text-label">
            <div className="text-fg-muted">Linker directives inside lifted.obj (no flag needed)</div>
            <ul className="mt-1 break-all font-mono text-fg-1">
              {f.linker_options.map((o) => (
                <li key={o}>{o}</li>
              ))}
            </ul>
          </div>
        )}
        {Object.keys(build.checks || {}).length > 0 && (
          <div className="mt-3 border-t border-line pt-2 text-label">
            <div className="text-fg-muted">Engine compile check (clang-21, Linux)</div>
            <ul className="mt-1 font-mono">
              {Object.entries(build.checks).map(([k, v]) => (
                <li key={k} className="flex justify-between gap-2">
                  <span className="text-fg-1">{k}</span>
                  <span className={v === "compiled" ? "text-ok" : "text-err"}>{v}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      <div className="rounded-lg border border-line bg-bg-1 p-4 text-dense">
        <h3 className="text-label font-semibold uppercase tracking-label text-fg-muted">Kit contents</h3>
        <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-0.5 font-mono text-label text-fg-1">
          {kitFiles.map((n) => (
            <li key={n} className="truncate">
              {n}
            </li>
          ))}
        </ul>
        {beside.length > 0 && (
          <p className="mt-2 text-label text-fg-muted">
            Beside <span className="font-mono text-fg-1">kit/</span> in the zip:{" "}
            <span className="font-mono text-fg-1">{beside.join(", ")}</span>
          </p>
        )}
        {!build.inputs?.object_in_kit && (
          <p className="mt-2 text-label text-warn">
            No lifted.obj in this kit: the engine has no clang-21. build.ps1 -CompileIr makes it from clean.ll with clang 21 or newer.
          </p>
        )}
        {kitArtifact && (
          <a href={`/api/jobs/${jobId}/artifacts/harness-kit.zip`} download className={`${btn} mt-3 inline-block`}>
            Download {kitFile}
          </a>
        )}
      </div>
    </aside>
  );
}

/** The Harness tab: how to build and run the lifted code (PLAN_WEB_HARNESS.md W4). */
export function HarnessTab({ job, initialFn }) {
  const lift = job.lift;
  const kitArtifact = (lift?.artifacts || []).find((a) => a.name === "harness-kit.zip");
  const hasBuild = (lift?.artifacts || []).some((a) => a.name === "build.json");
  const { data, error, isLoading, mutate } = useSWR(hasBuild ? `/api/jobs/${job.id}/lift/build` : null, fetcher, {
    revalidateOnFocus: false,
  });
  const build = data?.build || data?.data?.build || null;

  if (!lift?.requested || lift.state !== "completed") {
    return <p className="text-sm text-fg-muted">The harness kit is made when a lift completes.</p>;
  }
  if (!hasBuild) {
    return (
      <div className="rounded-lg border border-line bg-bg-1 p-5 text-sm text-fg-1">
        <p className="font-semibold text-fg-0">No harness kit for this lift.</p>
        <p className="mt-1 text-fg-muted">
          It was lifted with the kit turned off, or before the engine could make one. Start a new analysis with “Harness kit” on in Outputs.
        </p>
      </div>
    );
  }
  if (error) {
    return (
      <div role="alert" className="rounded-lg border border-err/40 bg-err/10 p-4 text-sm text-fg-1">
        The harness kit could not be loaded.
        <button type="button" onClick={() => mutate()} className={`${btn} ml-3`}>
          Retry
        </button>
      </div>
    );
  }
  if (isLoading || !build) return <p className="font-mono text-xs uppercase tracking-wider text-fg-muted">Loading the harness kit…</p>;
  return <HarnessWorkspace key={build.facts?.entry_symbol || "kit"} job={job} build={build} initialFn={initialFn} kitArtifact={kitArtifact} />;
}

function HarnessWorkspace({ job, build, initialFn, kitArtifact }) {
  const f = build.facts;
  const functions = useMemo(() => f.functions || [], [f.functions]);
  const fnBySymbol = useMemo(() => new Map(functions.map((x) => [x.symbol, x])), [functions]);
  const exportsList = useMemo(() => (f.exports || []).filter((e) => e.callable), [f.exports]);
  const otherExports = (f.exports || []).filter((e) => !e.callable);

  const startHarness = initialFn && fnBySymbol.has(initialFn) && harnessById(build, "funcs") ? "funcs" : defaultHarness(build);
  const [harnessId, setHarnessId] = useState(startHarness);
  const [fn, setFn] = useState(
    (initialFn && fnBySymbol.has(initialFn) && initialFn) ||
      (f.entry_symbol && fnBySymbol.has(f.entry_symbol) ? f.entry_symbol : functions[0]?.symbol) ||
      null
  );
  const [exportName, setExportName] = useState(exportsList[0]?.name || "");
  const [argsByKey, setArgsByKey] = useState({});
  const [programArgsText, setProgramArgsText] = useState("");
  const [os, setOs] = useState("windows");

  const h = harnessById(build, harnessId);
  const kitFile = kitFileName(job.originalFilename);

  // The function whose prototype drives the argument editor.
  const selectedExport = exportsList.find((e) => e.name === exportName) || null;
  const target = harnessId === "dll" ? fnBySymbol.get(selectedExport?.target) : harnessId === "funcs" ? fnBySymbol.get(fn) : null;
  const slots = slotsOf(target);
  const argKey = harnessId === "dll" ? `x:${exportName}` : `f:${fn}`;
  const args = argsByKey[argKey] || slots.map(defaultArg);
  const setArgs = (next) => setArgsByKey((m) => ({ ...m, [argKey]: next }));

  const tokens = [];
  let argError = null;
  slots.forEach((slot, i) => {
    try {
      tokens.push(toToken(args[i].kind, args[i].value, slot));
    } catch (e) {
      argError = argError || `argument ${i}: ${e.message}`;
    }
  });
  const prog = parseProgramArgs(programArgsText);
  const exportKey = selectedExport ? (selectedExport.noname ? `#${selectedExport.ordinal}` : selectedExport.name) : null;

  const run = argError
    ? ""
    : runLine(build, harnessId, { fn, exportName: exportKey, tokens, programArgs: prog.error ? [] : prog.args, os: "windows" });
  const diff = harnessId === "dll" && !argError ? diffLine(build, exportKey, tokens, "windows") : "";
  const steps = (build.steps?.[os] || []).filter((s) => s.group === "obj" || s.group === (harnessId === "entry" ? "main" : harnessId));
  const placeholders = placeholdersIn(steps);

  const harnessOptions = (build.harnesses || []).map((x) => [x.id, `${HARNESS_LABEL[x.id]?.[0] || x.id}${x.default ? " · default" : ""}`]);

  return (
    <div className="space-y-5">
      {/* Safety first: this runs code lifted from an uploaded sample. */}
      <div role="note" className="flex flex-wrap items-start gap-x-4 gap-y-2 rounded-lg border border-warn/40 bg-warn/10 px-4 py-3 text-dense text-fg-1">
        <p className="min-w-[16rem] flex-1">
          <span className="font-semibold text-warn">Run only inside an isolated Windows x64 VM.</span> The harness executes code lifted from the
          uploaded sample. Building is safe anywhere; running is not. PEEK-A-BOO never runs it for you.
        </p>
        {kitArtifact && (
          <a
            href={`/api/jobs/${job.id}/artifacts/harness-kit.zip`}
            download
            className="pkb-press pkb-blade shrink-0 rounded-md bg-accent px-3.5 py-1.5 text-dense font-medium text-white hover:bg-accent-press"
          >
            Download harness kit
          </a>
        )}
      </div>

      <div className="grid items-start gap-6 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="pkb-reveal min-w-0 rounded-lg border border-line bg-bg-1 px-5 py-5 sm:pl-8">
          <Step n={1} title="Choose what to run" hint={h ? HARNESS_LABEL[h.id]?.[1] : "This kit has no harness."}>
            {harnessOptions.length > 0 ? (
              <Segmented label="Harness" options={harnessOptions} value={harnessId} onChange={setHarnessId} />
            ) : (
              <p className="text-dense text-fg-muted">No public function was found in clean.ll.</p>
            )}
          </Step>

          {h && (
            <Step
              n={2}
              title={harnessId === "main" || harnessId === "entry" ? "Program arguments" : harnessId === "dll" ? "Export and arguments" : "Function and arguments"}
              hint={
                harnessId === "main"
                  ? "The harness passes argc, argv and envp to the lifted main, the same driver Tier 2 verification uses."
                  : harnessId === "entry"
                    ? "The lifted entry point runs the image's own start-up code before main."
                    : "One token per parameter. Slot types come from the lifted prototype, which does not keep source types: a float on the stack is an i64 slot, so give it f32."
              }
            >
              {(harnessId === "main" || harnessId === "entry") && (
                <div>
                  <label htmlFor="harness-progargs" className="sr-only">
                    Program arguments
                  </label>
                  <input
                    id="harness-progargs"
                    value={programArgsText}
                    onChange={(e) => setProgramArgsText(e.target.value)}
                    placeholder="arguments the original program takes (optional)"
                    spellCheck={false}
                    aria-invalid={prog.error ? "true" : undefined}
                    className={`${field} w-full max-w-lg py-1.5 ${prog.error ? "border-err" : ""}`}
                  />
                  {prog.error && <p className="mt-1 text-label text-err">{prog.error}</p>}
                  {f.entry_symbol && (
                    <p className="mt-2 font-mono text-label text-fg-muted">
                      calls {f.entry_symbol} as {ENTRY_KIND[f.entry_kind] || f.entry_kind}
                    </p>
                  )}
                </div>
              )}

              {harnessId === "funcs" && (
                <div className="space-y-3">
                  <FunctionPicker functions={functions} value={fn} onChange={setFn} rootSymbol={f.entry_symbol} />
                  {target && <Prototype fn={target} />}
                  {target && <ArgsEditor slots={slots} args={args} onChange={setArgs} />}
                </div>
              )}

              {harnessId === "dll" && (
                <div className="space-y-3">
                  {exportsList.length ? (
                    <div className="flex flex-wrap items-center gap-2">
                      <label htmlFor="harness-export" className="text-dense text-fg-muted">
                        Export
                      </label>
                      <select id="harness-export" value={exportName} onChange={(e) => setExportName(e.target.value)} className={`${field} py-1`}>
                        {exportsList.map((e) => (
                          <option key={e.name} value={e.name}>
                            {e.noname ? `#${e.ordinal} (no name)` : e.name} → {e.target}
                          </option>
                        ))}
                      </select>
                    </div>
                  ) : (
                    <p className="text-dense text-fg-muted">No callable export: the .def maps none to a lifted function.</p>
                  )}
                  {target && <Prototype fn={target} />}
                  {target && <ArgsEditor slots={slots} args={args} onChange={setArgs} />}
                  {otherExports.length > 0 && (
                    <p className="text-label text-fg-muted">
                      Not callable here: {otherExports.map((e) => `${e.name} (${e.data ? "data" : e.forwarder ? "forwarder" : "untyped"})`).join(", ")}
                    </p>
                  )}
                </div>
              )}
            </Step>
          )}

          {h && (
            <Step
              n={3}
              title="Build the kit"
              hint={
                os === "windows"
                  ? "On the VM with LLVM and the VS 2022 Build Tools. build.ps1 finds the toolchain, picks the libraries for this sample's CRT and links."
                  : "Cross-build on Linux with clang-21 and lld-link-21. Copy the Windows import libraries to $PKB_WINSDK once (README.txt in the kit lists the layout)."
              }
            >
              <div className="mb-2">
                <Segmented
                  label="Build host"
                  options={[
                    ["windows", "Windows (PowerShell)"],
                    ["linux", "Linux cross-build"],
                  ]}
                  value={os}
                  onChange={setOs}
                />
              </div>
              {build.linkable ? (
                <CodeBlock label="build commands" lines={buildLines(harnessId, os, kitFile)} />
              ) : (
                <p role="alert" className="text-dense text-err">
                  No link recipe for CRT profile {f.crt_profile}: the kit has compile steps only.
                </p>
              )}
              <details className="mt-3 text-dense">
                <summary className="cursor-pointer select-none text-fg-1 hover:text-fg-0">What the script runs ({steps.length} steps)</summary>
                <ol className="mt-2 space-y-3">
                  {steps.map((s) => (
                    <li key={s.id}>
                      <div className="flex flex-wrap items-baseline gap-x-2">
                        <span className="font-mono text-label text-accent-text">{s.id}</span>
                        <span className="text-label text-fg-muted">
                          {s.note}
                          {s.optional ? " Skipped when lifted.obj is in the kit." : ""}
                        </span>
                      </div>
                      <CodeBlock label={s.id} lines={[stepText(s.argv)]} />
                    </li>
                  ))}
                </ol>
                {placeholders.length > 0 && (
                  <dl className="mt-3 space-y-0.5 text-label">
                    {placeholders.map((p) => (
                      <div key={p} className="flex gap-2">
                        <dt className="font-mono text-fg-1">{`\${${p}}`}</dt>
                        <dd className="text-fg-muted">{os === "linux" ? `$PKB_WINSDK copy of ${PLACEHOLDER_HELP[p] || p}` : PLACEHOLDER_HELP[p] || p}</dd>
                      </div>
                    ))}
                  </dl>
                )}
              </details>
            </Step>
          )}

          {h && (
            <Step
              n={4}
              title="Run it"
              hint={os === "linux" ? "The executables are Windows x64 programs: copy the kit folder to the VM and run them there." : "From the kit folder, in the VM."}
            >
              {argError ? (
                <p role="alert" className="text-dense text-err">
                  Fix {argError} to get the run line.
                </p>
              ) : (
                <CodeBlock label="run line" lines={[run]} />
              )}
              {harnessId === "main" && (
                <>
                  <p className="mt-3 text-dense text-fg-muted">Compare with the original program (stdout and exit code):</p>
                  <CodeBlock
                    label="compare line"
                    lines={[
                      `powershell -NoProfile -ExecutionPolicy Bypass -File .\\build.ps1 -Harness main -Compare <original.exe>${
                        prog.args.length && !prog.error ? ` -RunArgs ${prog.args.join(",")}` : ""
                      }`,
                    ]}
                  />
                </>
              )}
              {harnessId === "dll" && diff && (
                <>
                  <p className="mt-3 text-dense text-fg-muted">Call the same export of the original DLL with the same arguments and compare:</p>
                  <CodeBlock label="diff line" lines={[diff]} />
                </>
              )}
              {harnessId !== "main" && harnessId !== "entry" && <ReadingGuide diff={harnessId === "dll"} />}
            </Step>
          )}
        </div>

        <Facts build={build} jobId={job.id} kitFile={kitFile} kitArtifact={kitArtifact} />
      </div>

      {build.warnings?.length > 0 && (
        <div className="rounded-lg border border-line bg-bg-1 p-4">
          <h3 className="text-label font-semibold uppercase tracking-label text-fg-muted">Read before trusting a result</h3>
          <ul className="mt-2 space-y-1 text-dense text-fg-1">
            {build.warnings.map((w) => (
              <li key={w} className="flex gap-2">
                <span aria-hidden="true" className="text-warn">
                  ·
                </span>
                <span>{w}</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {build.sources?.["harness_main.c"] && (
        <details className="rounded-lg border border-line bg-bg-1 p-4 text-dense">
          <summary className="cursor-pointer select-none font-semibold text-fg-0">harness_main.c</summary>
          <pre className="code-view mt-3 overflow-x-auto rounded-md border border-line bg-bg-0 px-3 py-2.5 text-dense text-fg-0">
            {build.sources["harness_main.c"]}
          </pre>
        </details>
      )}
    </div>
  );
}

function Prototype({ fn }) {
  return (
    <div className="space-y-1.5 rounded-md border border-line bg-bg-0 px-3 py-2">
      <div className="break-all font-mono text-dense text-tok-global">{prototypeText(fn)}</div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-label text-fg-muted">
        <span>va {fn.va}</span>
        <span>{fn.signature?.cc === "vectorcall" ? "__vectorcall" : "Win64 calling convention"}</span>
        {fn.address_taken && <span>address taken</span>}
        <Notes notes={fn.notes} />
      </div>
    </div>
  );
}

function ReadingGuide({ diff }) {
  const rows = [
    ["ret.i64= ret.hex= ret.i32=", "integer return (RAX); ret.i32 is the low half, signed"],
    ["ret.f64= / ret.f32=", "floating-point return (XMM0)"],
    ["ret.laneN=", "vector return, one 64-bit lane per line"],
    ["bufN.arg= hex=", "a buf: argument, dumped after the call"],
    ["status=ok", "the call returned (exit 0)"],
    ["status=fault code=", "the lifted code faulted (exit 3); 0xc0000005 is an access violation"],
    ["error=", "a bad token or argument count (exit 2)"],
  ];
  if (diff) rows.push(["verdict=same / different", "lifted vs original (exit 0 or 4)"]);
  return (
    <details className="mt-3 text-dense">
      <summary className="cursor-pointer select-none text-fg-1 hover:text-fg-0">Reading the output</summary>
      <dl className="mt-2 grid grid-cols-[minmax(0,13rem)_minmax(0,1fr)] gap-x-4 gap-y-1 text-label">
        {rows.map(([k, v]) => (
          <div key={k} className="contents">
            <dt className="font-mono text-fg-1">PKB_HARNESS {k}</dt>
            <dd className="text-fg-muted">{v}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}
