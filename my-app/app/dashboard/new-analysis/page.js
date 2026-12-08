"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import useSWR from "swr";
import { toast } from "sonner";
import { fetcher } from "@/lib/api/fetcher";
import { probePe, vaInExecutableSection } from "@/lib/lift/pe-probe";
import { fieldHelp, parseLiftOptions, schemaDefaults, VA_RE } from "@/lib/lift/options";
import { buildCommandPreview, PROFILES } from "@/lib/lift/flags";
import { checkExternMap, checkHints } from "@/lib/lift/uploads";
import { HeaderProbeCard } from "./_components/header-probe-card";
import { Field, Segmented, Toggle } from "./_components/form-controls";

const PROFILE_LABELS = { fast: "Fast", standard: "Standard", thorough: "Thorough" };
const ENTRY_MODES = [
  ["auto", "Auto (recommended)"],
  ["main", "main"],
  ["pe_entry", "PE entry"],
  ["va", "Custom VA"],
];

function changedFields(values, defaults) {
  const out = {};
  for (const [k, v] of Object.entries(values)) {
    if (v === undefined || v === "") continue;
    if (defaults[k] !== v) out[k] = v;
  }
  return out;
}

async function readProbe(file) {
  let probe = probePe(await file.slice(0, 4096).arrayBuffer());
  if (probe.isPe && probe.truncated) {
    // Large headers: read a little more to see the whole section table.
    probe = probePe(await file.slice(0, 65536).arrayBuffer());
  }
  return probe;
}

// The upload limit of POST /api/jobs (app/api/jobs/route.js).
const MAX_BINARY_BYTES = 20 * 1024 * 1024;

export default function NewAnalysisPage() {
  const router = useRouter();
  const { data: me } = useSWR("/api/auth/me", fetcher);
  const { data: health } = useSWR("/api/lift/health", fetcher, { revalidateOnFocus: false });
  const isAdmin = (me?.user || me?.data?.user)?.role === "admin";
  const coffAvailable = Boolean(health?.coff ?? health?.data?.coff);
  const lifterAvailable = (health?.available ?? health?.data?.available) !== false;

  const [file, setFile] = useState(null);
  const [probe, setProbe] = useState(null);
  const [dragging, setDragging] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [liftEnabled, setLiftEnabled] = useState(true);
  const [profile, setProfile] = useState("standard");
  const [entryMode, setEntryMode] = useState("auto");
  const [entryVa, setEntryVa] = useState("");
  const [outputs, setOutputs] = useState({ opt_ll: false, coff_obj: false, harness_kit: true });
  const advancedDefaults = useMemo(() => schemaDefaults("advanced"), []);
  const diagnosticsDefaults = useMemo(() => schemaDefaults("diagnostics"), []);
  const [advanced, setAdvanced] = useState(advancedDefaults);
  const [diagnostics, setDiagnostics] = useState(diagnosticsDefaults);
  const [hintsFile, setHintsFile] = useState(null);
  const [externFile, setExternFile] = useState(null);
  const [uploadErrors, setUploadErrors] = useState({});

  const liftable = !probe || probe.liftable === true;
  const liftActive = liftEnabled && liftable && lifterAvailable;

  const liftOptions = useMemo(() => {
    const opts = { profile };
    opts.entry = entryMode === "va" ? { mode: "va", va: entryVa.trim() } : { mode: entryMode };
    const outs = changedFields(outputs, { opt_ll: false, coff_obj: false, harness_kit: true });
    if (Object.keys(outs).length) opts.outputs = outs;
    const adv = changedFields(advanced, advancedDefaults);
    if (Object.keys(adv).length) opts.advanced = adv;
    if (isAdmin) {
      const diag = changedFields(diagnostics, diagnosticsDefaults);
      if (diagnostics.deobf_section === "") delete diag.deobf_section;
      if (Object.keys(diag).length) opts.diagnostics = diag;
    }
    return opts;
  }, [profile, entryMode, entryVa, outputs, advanced, advancedDefaults, diagnostics, diagnosticsDefaults, isAdmin]);

  const validation = useMemo(() => {
    const result = parseLiftOptions(liftOptions, { role: isAdmin ? "admin" : "user", coffAvailable });
    const errors = result.ok ? [] : [...result.errors];
    if (entryMode === "va" && probe?.sections?.length && VA_RE.test(entryVa.trim())) {
      if (!probe.isDll && !vaInExecutableSection(probe, entryVa.trim())) {
        errors.push("entry.va: not inside an executable section of this image");
      }
    }
    return errors;
  }, [liftOptions, isAdmin, coffAvailable, entryMode, entryVa, probe]);

  const preview = useMemo(
    () =>
      buildCommandPreview(liftOptions, {
        isDll: Boolean(probe?.isDll),
        root: entryMode === "va" ? entryVa.trim() || null : entryMode === "pe_entry" ? probe?.entryVa || null : null,
      }).join(" "),
    [liftOptions, probe, entryMode, entryVa]
  );

  const selectFile = async (selected) => {
    setFile(selected || null);
    setError("");
    setProbe(null);
    if (!selected) return;
    if (selected.size > MAX_BINARY_BYTES) {
      const msg = `${selected.name} is ${(selected.size / (1024 * 1024)).toFixed(1)} MB; the limit is 20 MB.`;
      setFile(null);
      setError(msg);
      toast.error(msg);
      return;
    }
    const info = await readProbe(selected);
    setProbe(info);
    if (!info.isPe) {
      toast.error(info.error);
    } else if (!info.liftable) {
      toast.warning("x86 image: lifting is x64 only. Triage still runs.");
    }
  };

  const onUpload = async (kind, selected) => {
    const setter = kind === "hints" ? setHintsFile : setExternFile;
    setter(selected || null);
    if (!selected) {
      setUploadErrors((e) => ({ ...e, [kind]: null }));
      return;
    }
    const text = await selected.slice(0, 6 * 1024 * 1024).text();
    const err = kind === "hints" ? checkHints(text, selected.size) : checkExternMap(text, selected.size);
    setUploadErrors((e) => ({ ...e, [kind]: err }));
  };

  const resetAdvanced = () => {
    setAdvanced(advancedDefaults);
    setDiagnostics(diagnosticsDefaults);
  };

  const handleSubmit = async () => {
    if (!file) {
      const msg = "Please select a binary file (.exe or .dll).";
      setError(msg);
      toast.error(msg);
      return;
    }
    if (probe && !probe.isPe) {
      setError(probe.error);
      return;
    }
    if (liftActive && (validation.length || uploadErrors.hints || uploadErrors.externMap)) {
      setError("Fix the lift options first.");
      return;
    }

    setIsSubmitting(true);
    setError("");
    const toastId = toast.loading("Uploading binary and initiating analysis...");

    try {
      const formData = new FormData();
      formData.append("binary", file);
      if (liftActive) {
        formData.append("liftOptions", JSON.stringify(liftOptions));
        if (hintsFile) formData.append("hints", hintsFile);
        if (externFile) formData.append("externMap", externFile);
      }

      const response = await fetch("/api/jobs", { method: "POST", body: formData });
      const data = await response.json();

      if (!response.ok) {
        const details = data?.error?.details;
        throw new Error(
          [data?.error?.message || data?.message || "Failed to submit job.", ...(Array.isArray(details) ? details : [])].join(" ")
        );
      }

      toast.success("Job submitted. Opening the workspace...", { id: toastId });
      const jobId = data?.job?.id || data?.data?.job?.id;
      router.push(`/dashboard/jobs/${jobId}`);
    } catch (err) {
      const errorMsg = err.message || "Failed to submit job.";
      setError(errorMsg);
      toast.error(errorMsg, { id: toastId });
    } finally {
      setIsSubmitting(false);
    }
  };

  const setAdv = (k, v) => setAdvanced((a) => ({ ...a, [k]: v }));
  const setDiag = (k, v) => setDiagnostics((d) => ({ ...d, [k]: v }));

  return (
    <div className="px-6 py-6 lg:px-8">
      <div className="mb-5">
        <h1 className="text-2xl font-semibold">New Analysis</h1>
        <p className="mt-1 text-sm text-fg-muted">
          Upload a PE binary for triage (capa, DIE, headers, strings) and lift x64 code to LLVM IR.
        </p>
      </div>

      <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        {/* ── Upload ── (stays in view beside the long lift card on wide screens) */}
        <div className="space-y-5 xl:sticky xl:top-6 xl:self-start">
          <div>
            <h2 className="text-base font-semibold">Binary</h2>
            <p className="mb-4 mt-1 text-xs text-fg-muted">
              <code>.exe</code> / <code>.dll</code>, at most 20 MB. Triage accepts x86 and x64; lifting is x64 only.
            </p>
            <label
              htmlFor="file-upload"
              onDragOver={(e) => {
                e.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(e) => {
                e.preventDefault();
                setDragging(false);
                selectFile(e.dataTransfer.files?.[0]);
              }}
              className={`flex cursor-pointer flex-col items-center justify-center rounded-md border border-dashed p-8 transition-colors duration-(--dur-fast) has-[input:focus-visible]:outline has-[input:focus-visible]:outline-2 has-[input:focus-visible]:outline-offset-2 has-[input:focus-visible]:outline-[var(--accent)] ${
                dragging ? "border-accent bg-accent-weak" : file ? "border-line-strong bg-bg-1" : "border-line-strong bg-bg-1 hover:border-fg-muted hover:bg-bg-2"
              }`}
            >
              <svg aria-hidden="true" viewBox="0 0 24 24" className="mb-2 h-5 w-5 text-fg-muted" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                <path d="M12 16V4M7 9l5-5 5 5M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3" />
              </svg>
              <span className="text-sm font-medium text-fg-0">{dragging ? "Drop to select" : "Click to upload or drag and drop"}</span>
              <span className="mt-1.5 max-w-full truncate font-mono text-xs text-fg-2">
                {file ? `${file.name} (${(file.size / 1024).toFixed(1)} KB)` : "No file selected yet."}
              </span>
              <input
                id="file-upload"
                type="file"
                accept=".exe,.dll"
                className="sr-only"
                onChange={(e) => selectFile(e.target.files?.[0])}
              />
            </label>
          </div>

          {probe && <HeaderProbeCard probe={probe} />}
        </div>

        {/* ── Lift card ── */}
        <div className="rounded-lg border border-line bg-bg-1">
          <div className="flex items-center justify-between gap-4 border-b border-line px-5 py-4">
            <div>
              <h2 className="text-base font-semibold">Lift to LLVM IR</h2>
              <p className="font-mono text-xs text-fg-muted">
                pkb-lift {health?.lifter?.commit || health?.data?.lifter?.commit ? `@ ${health?.lifter?.commit || health?.data?.lifter?.commit}` : ""}
                {!lifterAvailable && <span className="ml-2 text-err">lifter unavailable</span>}
              </p>
            </div>
            <Toggle
              id="lift-enabled"
              label="Lift"
              checked={liftActive}
              disabled={!liftable || !lifterAvailable}
              onChange={setLiftEnabled}
            />
          </div>

          {!liftable && (
            <p role="alert" className="mx-5 mt-4 rounded-md border border-warn/40 bg-warn/10 p-2.5 text-xs text-warn">
              {probe?.liftError}
            </p>
          )}

          <fieldset disabled={!liftActive} className="space-y-5 px-5 py-4 disabled:opacity-50">
            <Field label="Profile" help="Fast drops --resolve-targets and --ipcp. Thorough raises --max-iterations to 20.">
              <Segmented
                name="profile"
                value={profile}
                onChange={setProfile}
                options={["fast", "standard", "thorough"].map((p) => [p, PROFILE_LABELS[p]])}
              />
            </Field>

            <Field
              label="Entry"
              help={
                probe?.isDll
                  ? "DLL: lifted with --dll and an exports .def file; the entry choice is ignored."
                  : "Auto: the MSVC main from mainCRTStartup, else the PE entry point (CRT startup lifted too)."
              }
            >
              <Segmented name="entry" value={entryMode} onChange={setEntryMode} options={ENTRY_MODES} />
              {entryMode === "va" && (
                <input
                  aria-label="Custom root VA"
                  value={entryVa}
                  onChange={(e) => setEntryVa(e.target.value)}
                  placeholder="0x140001000"
                  spellCheck={false}
                  className="mt-2 w-56 rounded-md border border-control bg-bg-0 px-2 py-1.5 font-mono text-sm text-fg-0 placeholder:text-fg-muted outline-none transition-colors duration-(--dur-fast) focus:border-accent focus:ring-2 focus:ring-[var(--accent-ring)]"
                />
              )}
            </Field>

            <Field label="Outputs" help="clean.ll (LLVM 21 IR), report.json and lift.log are always produced. The harness kit adds build commands and C harnesses for running the lifted code on Windows.">
              <div className="flex flex-wrap gap-4 text-sm">
                <label className="inline-flex min-h-6 cursor-pointer items-center gap-2 text-fg-1 hover:text-fg-0">
                  <input type="checkbox" checked={outputs.opt_ll} onChange={(e) => setOutputs((o) => ({ ...o, opt_ll: e.target.checked }))} />
                  Optimized IR (opt.ll, O3)
                </label>
                {coffAvailable && (
                  <label className="inline-flex min-h-6 cursor-pointer items-center gap-2 text-fg-1 hover:text-fg-0">
                    <input type="checkbox" checked={outputs.coff_obj} onChange={(e) => setOutputs((o) => ({ ...o, coff_obj: e.target.checked }))} />
                    COFF .obj (clang-21)
                  </label>
                )}
                <label className="inline-flex min-h-6 cursor-pointer items-center gap-2 text-fg-1 hover:text-fg-0">
                  <input type="checkbox" checked={outputs.harness_kit} onChange={(e) => setOutputs((o) => ({ ...o, harness_kit: e.target.checked }))} />
                  Harness kit (build.json, harnesses, build scripts)
                </label>
              </div>
            </Field>

            <details className="group border-t border-line pt-2">
              <summary className="-mx-2 flex cursor-pointer select-none items-center gap-2 rounded-md px-2 py-2 text-sm font-semibold transition-colors duration-(--dur-fast) hover:bg-bg-2">
                <svg aria-hidden="true" viewBox="0 0 16 16" className="pkb-chevron h-3 w-3 text-fg-muted" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 4l4 4-4 4" /></svg>
                Advanced
              </summary>
              <div className="pkb-disclosure grid gap-4 pb-1 pt-3 sm:grid-cols-2">
                <Field label="Max iterations" help={`${fieldHelp("advanced", "max_iterations")} Empty: ${PROFILES[profile].maxIterations}.`}>
                  <input
                    type="number" min={1} max={50} aria-label="Max iterations"
                    value={advanced.max_iterations ?? ""}
                    placeholder={String(PROFILES[profile].maxIterations)}
                    onChange={(e) => setAdv("max_iterations", e.target.value === "" ? undefined : Number(e.target.value))}
                    className="w-28 rounded-md border border-control bg-bg-0 px-2 py-1 font-mono text-sm text-fg-0 placeholder:text-fg-muted outline-none transition-colors duration-(--dur-fast) focus:border-accent focus:ring-2 focus:ring-[var(--accent-ring)]"
                  />
                </Field>
                <Field label="Timeout (s)" help={fieldHelp("advanced", "timeout_s")}>
                  <input
                    type="number" min={30} max={isAdmin ? 1800 : 600} aria-label="Timeout in seconds"
                    value={advanced.timeout_s}
                    onChange={(e) => setAdv("timeout_s", Number(e.target.value))}
                    className="w-28 rounded-md border border-control bg-bg-0 px-2 py-1 font-mono text-sm text-fg-0 placeholder:text-fg-muted outline-none transition-colors duration-(--dur-fast) focus:border-accent focus:ring-2 focus:ring-[var(--accent-ring)]"
                  />
                </Field>
                <Field label="CRT boundary" help={fieldHelp("advanced", "crt_boundary")}>
                  <input
                    aria-label="CRT boundary" spellCheck={false}
                    value={advanced.crt_boundary}
                    onChange={(e) => setAdv("crt_boundary", e.target.value.trim())}
                    className="w-40 rounded-md border border-control bg-bg-0 px-2 py-1 font-mono text-sm text-fg-0 placeholder:text-fg-muted outline-none transition-colors duration-(--dur-fast) focus:border-accent focus:ring-2 focus:ring-[var(--accent-ring)]"
                  />
                </Field>
                {[
                  ["crt_startup", "CRT startup", ["auto", "on", "off"]],
                  ["check_image_addresses", "Check image addresses", ["off", "warn", "error"]],
                  ["event_detail", "Event detail", ["basic", "detailed"]],
                ].map(([k, label, values]) => (
                  <Field key={k} label={label} help={fieldHelp("advanced", k)}>
                    <select
                      aria-label={label}
                      value={advanced[k]}
                      onChange={(e) => setAdv(k, e.target.value)}
                      className="rounded-md border border-control bg-bg-0 px-2 py-1 text-sm text-fg-0 outline-none transition-colors duration-(--dur-fast) focus:border-accent focus:ring-2 focus:ring-[var(--accent-ring)]"
                    >
                      {values.map((v) => (
                        <option key={v} value={v}>{v}</option>
                      ))}
                    </select>
                  </Field>
                ))}
                {[
                  ["strict_semantics", "Strict semantics"],
                  ["vector_returns", "Vector returns"],
                  ["translate_indirect_calls", "Translate indirect calls"],
                  ["ipcp_closed_world", "IPCP closed world"],
                  ["no_abi", "No ABI recovery"],
                ].map(([k, label]) => (
                  <Field key={k} label={label} help={fieldHelp("advanced", k)}>
                    <Toggle id={`adv-${k}`} label={label} checked={Boolean(advanced[k])} onChange={(v) => setAdv(k, v)} />
                    {k === "ipcp_closed_world" && advanced[k] && (
                      <p className="mt-1 text-xs text-warn">Asserts the lifted tree is the whole program. Wrong for libraries and callbacks.</p>
                    )}
                  </Field>
                ))}

                <Field label="Hints trace (JSONL, ≤ 5 MB)" help="A runtime trace that seeds indirect targets.">
                  <input type="file" accept=".jsonl,.json,.txt" aria-label="Hints trace" onChange={(e) => onUpload("hints", e.target.files?.[0])} className="max-w-full text-xs text-fg-muted file:mr-3 file:cursor-pointer file:rounded-md file:border file:border-control file:bg-bg-2 file:px-2.5 file:py-1 file:text-fg-0 hover:file:bg-bg-hover" />
                  {uploadErrors.hints && <p className="mt-1 text-xs text-err">{uploadErrors.hints}</p>}
                </Field>
                <Field label="Extern map (≤ 256 KB)" help='Lines of "<hex va> <symbol>" naming unnamed externals.'>
                  <input type="file" accept=".map,.txt" aria-label="Extern map" onChange={(e) => onUpload("externMap", e.target.files?.[0])} className="max-w-full text-xs text-fg-muted file:mr-3 file:cursor-pointer file:rounded-md file:border file:border-control file:bg-bg-2 file:px-2.5 file:py-1 file:text-fg-0 hover:file:bg-bg-hover" />
                  {uploadErrors.externMap && <p className="mt-1 text-xs text-err">{uploadErrors.externMap}</p>}
                </Field>

                <div className="sm:col-span-2">
                  <button type="button" onClick={resetAdvanced} className="pkb-press rounded-md border border-line-strong bg-bg-2 px-3 py-1 text-xs text-fg-1 hover:bg-bg-hover hover:text-fg-0">
                    Reset to defaults
                  </button>
                </div>
              </div>
            </details>

            {isAdmin && (
              <details className="border-t border-line pt-2">
                <summary className="-mx-2 flex cursor-pointer select-none items-center gap-2 rounded-md px-2 py-2 text-sm font-semibold transition-colors duration-(--dur-fast) hover:bg-bg-2">
                  <svg aria-hidden="true" viewBox="0 0 16 16" className="pkb-chevron h-3 w-3 text-fg-muted" fill="none" stroke="currentColor" strokeWidth="2"><path d="M6 4l4 4-4 4" /></svg>
                  Diagnostics <span className="rounded-sm bg-warn/15 px-1.5 py-px text-label font-semibold uppercase tracking-label text-warn">admin</span>
                </summary>
                <div className="pkb-disclosure grid gap-4 pb-1 pt-3 sm:grid-cols-2">
                  {[
                    ["all_functions", "All functions"],
                    ["block_lift", "Block lift"],
                    ["verify_each", "Verify each pass"],
                    ["time_passes", "Time passes"],
                    ["semantics_overlay", "Semantics overlay"],
                  ].map(([k, label]) => (
                    <Field key={k} label={label} help={fieldHelp("diagnostics", k)}>
                      <Toggle id={`diag-${k}`} label={label} checked={Boolean(diagnostics[k])} onChange={(v) => setDiag(k, v)} />
                    </Field>
                  ))}
                  <Field label="Min function size" help={fieldHelp("diagnostics", "min_func_size")}>
                    <input
                      type="number" min={16} max={4096} aria-label="Min function size"
                      value={diagnostics.min_func_size}
                      onChange={(e) => setDiag("min_func_size", Number(e.target.value))}
                      className="w-28 rounded-md border border-control bg-bg-0 px-2 py-1 font-mono text-sm text-fg-0 placeholder:text-fg-muted outline-none transition-colors duration-(--dur-fast) focus:border-accent focus:ring-2 focus:ring-[var(--accent-ring)]"
                    />
                  </Field>
                  <Field label="Deobfuscate section" help={fieldHelp("diagnostics", "deobf_section")}>
                    <input
                      aria-label="Deobfuscate section" spellCheck={false} placeholder=".vmp0"
                      value={diagnostics.deobf_section ?? ""}
                      onChange={(e) => setDiag("deobf_section", e.target.value.trim() || null)}
                      className="w-32 rounded-md border border-control bg-bg-0 px-2 py-1 font-mono text-sm text-fg-0 placeholder:text-fg-muted outline-none transition-colors duration-(--dur-fast) focus:border-accent focus:ring-2 focus:ring-[var(--accent-ring)]"
                    />
                  </Field>
                  <Field label="Signature solver" help="Shadow runs the solver beside the heuristics and logs disagreements.">
                    <select
                      aria-label="Signature solver"
                      value={diagnostics.signature_solver}
                      onChange={(e) => setDiag("signature_solver", e.target.value)}
                      className="rounded-md border border-control bg-bg-0 px-2 py-1 text-sm text-fg-0 outline-none transition-colors duration-(--dur-fast) focus:border-accent focus:ring-2 focus:ring-[var(--accent-ring)]"
                    >
                      <option value="off">off</option>
                      <option value="shadow">shadow</option>
                    </select>
                  </Field>
                </div>
              </details>
            )}

            <div>
              <p className="mb-1.5 text-label font-semibold uppercase tracking-label text-fg-muted">Effective command (preview, not sent)</p>
              <pre className="code-view max-h-40 overflow-auto whitespace-pre-wrap break-words rounded-md border border-line bg-bg-0 p-3 text-xs leading-relaxed text-fg-2">
                {preview}
              </pre>
            </div>

            {liftActive && validation.length > 0 && (
              <ul role="alert" className="pkb-reveal space-y-1 rounded-md border border-err/40 bg-err/10 p-2.5 text-xs text-err">
                {validation.map((v) => (
                  <li key={v}>{v}</li>
                ))}
              </ul>
            )}
          </fieldset>
        </div>
      </div>

      {error && (
        <div role="alert" className="pkb-reveal mt-4 rounded-md border border-err/40 bg-err/10 p-2.5 text-xs text-err">
          {error}
        </div>
      )}

      <div className="sticky bottom-0 z-10 -mx-6 -mb-6 mt-5 flex justify-end border-t border-line bg-bg-0 px-6 py-3 lg:-mx-8 lg:px-8">
        <button
          onClick={handleSubmit}
          disabled={isSubmitting}
          className="pkb-press pkb-blade cursor-pointer rounded-md bg-accent px-6 py-2 font-medium text-white hover:bg-accent-press disabled:opacity-60"
        >
          {isSubmitting ? "Submitting..." : liftActive ? "Analyze and lift" : "Analyze binary"}
        </button>
      </div>
    </div>
  );
}
