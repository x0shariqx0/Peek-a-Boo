"use client";

// Plain-language definitions shown on hover; the counts come from LIFT_REPORT.
// Only counters that mean the IR is less trustworthy turn amber when non-zero;
// the rest describe how signatures were recovered and stay neutral.
const ATTENTION = new Set(["no_signature", "unresolved_indirect", "guessed_arity_calls", "raw_image_constants", "unsupported_insn_classes", "unnamed_externals"]);
const COUNTERS = [
  ["functions", "functions", "Functions of the sample that the lifter recovered (lifter helpers not included)."],
  ["no_signature", "no signature", "Functions whose parameters and return type could not be recovered."],
  ["ret_by_vote", "ret by vote", "Functions whose return type was chosen by a vote across call sites rather than proven."],
  ["variadic", "variadic", "Functions treated as taking a variable number of arguments."],
  ["state_fallback", "state fallback", "Functions where signature recovery fell back to a conservative assumption. The Details pane lists the reasons."],
  ["unresolved_indirect", "unresolved indirect", "Indirect calls whose target the lifter could not resolve."],
  ["guessed_arity_calls", "guessed arity", "Calls whose argument count was guessed."],
  ["speculative_arg_loads", "spec. arg loads", "Argument values loaded speculatively, without proof the callee reads them."],
  ["raw_image_constants", "raw image consts", "Constants that point into the image but were kept as raw numbers instead of symbol references."],
  ["unsupported_insn_classes", "unsupported insns", "Instruction classes the lifter could not translate."],
  ["unnamed_externals", "unnamed externals", "External functions without a resolved name."],
];

/** LIFT_REPORT counters, CRT-startup decision, chosen root and lifter version. */
export function LiftSummaryStrip({ lift }) {
  const r = lift.liftReport || {};
  return (
    <div className="pkb-reveal pkb-cut overflow-hidden rounded-lg border border-line bg-bg-1">
      <div className="tabular flex flex-wrap items-center gap-x-6 gap-y-1 border-b border-line bg-bg-2 px-4 py-2 font-mono text-xs">
        <span>
          <span className="text-fg-muted">root </span>
          {lift.root?.strategy === "dll" ? "--dll" : `${lift.root?.va || "?"} (${lift.root?.strategy || "?"})`}
        </span>
        <span>
          <span className="text-fg-muted">crt-startup </span>
          {r.crt_startup ?? "?"}
        </span>
        <span>
          <span className="text-fg-muted">profile </span>
          {lift.options?.profile || "standard"}
        </span>
        {lift.durationS != null && (
          <span>
            <span className="text-fg-muted">time </span>
            {lift.durationS.toFixed(1)}s{lift.cached ? " (cached)" : ""}
          </span>
        )}
        <span className="ml-auto min-w-0 truncate text-fg-muted" title={lift.lifter?.binary_sha256 || undefined}>
          pkb-lift {lift.lifter?.commit ? String(lift.lifter.commit).slice(0, 10) : "?"}
          {lift.lifter?.binary_sha256 ? ` · ${lift.lifter.binary_sha256.slice(0, 12)}` : ""}
        </span>
      </div>
      {/* Two groups in one hairline grid: how signatures were recovered, then the
          counters that make the IR less trustworthy (ATTENTION). Same counters and
          values; zero readings recede so the non-zero ones carry the eye. */}
      <dl className="-mb-px -mr-px grid xl:grid-cols-[5fr_6fr]">
        {[COUNTERS.filter(([key]) => !ATTENTION.has(key)), COUNTERS.filter(([key]) => ATTENTION.has(key))].map((group, g) => (
          <div key={g} className={`grid grid-cols-3 ${g === 0 ? "sm:grid-cols-5 xl:[&>div:last-child]:border-r-line-strong" : "sm:grid-cols-6"}`}>
            {group.map(([key, label, help]) => {
              const value = r[key];
              const tone =
                ATTENTION.has(key) && value > 0 ? "text-warn" : key === "functions" || value > 0 ? "text-fg-0" : "text-fg-faint";
              return (
                <div key={key} className="flex cursor-help flex-col justify-between border-b border-r border-line px-3 py-2" title={help}>
                  <dt className="text-label leading-snug text-fg-muted">
                    {label}
                    <span className="sr-only">: {help}</span>
                  </dt>
                  <dd className={`tabular mt-0.5 font-mono text-sm ${tone}`}>{value ?? "–"}</dd>
                </div>
              );
            })}
          </div>
        ))}
      </dl>
      {lift.warnings?.length > 0 && (
        <ul className="break-words border-t border-line px-4 py-2 text-xs text-warn">
          {lift.warnings.map((w) => (
            <li key={w}>warning: {w}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
