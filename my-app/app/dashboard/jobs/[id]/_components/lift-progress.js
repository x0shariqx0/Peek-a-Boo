"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { useSWRConfig } from "swr";
import { Shuriken } from "@/ui/shuriken";

const PHASES = [
  ["queued", "Queued"],
  ["input_load", "Load"],
  ["lifting", "Lift"],
  ["pipeline", "Pipeline"],
  ["abi_recovery", "ABI"],
  ["late_discovery", "Late discovery"],
  ["output_write", "Write"],
  ["importing", "Import"],
];

function phaseIndex(lift) {
  if (lift.state === "importing") return PHASES.length - 1;
  if (lift.state === "queued" || lift.state === "submitting" || !lift.progress?.phase) return 0;
  let p = lift.progress.phase;
  if (p === "post_abi_deobf") p = "abi_recovery";
  const i = PHASES.findIndex(([id]) => id === p);
  return i === -1 ? 1 : i;
}

function useNow(active) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!active) return undefined;
    const t = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(t);
  }, [active]);
  return now;
}

/** Phase timeline, elapsed time against the timeout, and Cancel. */
export function LiftProgress({ jobId, lift }) {
  const { mutate } = useSWRConfig();
  const [cancelling, setCancelling] = useState(false);
  const now = useNow(true);
  const current = phaseIndex(lift);
  const started = lift.startedAt ? Date.parse(lift.startedAt) : null;
  const elapsed = started ? Math.max(0, Math.round((now - started) / 1000)) : 0;
  const timeout = lift.timeoutS || lift.options?.advanced?.timeout_s || 600;

  const cancel = async () => {
    setCancelling(true);
    try {
      const res = await fetch(`/api/jobs/${jobId}/lift`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error?.message || "Cancel failed.");
      toast.info("Cancelling the lift…");
      mutate(`/api/jobs/${jobId}`);
    } catch (err) {
      toast.error(err.message);
    } finally {
      setCancelling(false);
    }
  };

  return (
    <div className="pkb-reveal overflow-hidden rounded-lg border border-line bg-bg-1" aria-busy="true">
      {/* Signature: the in-flight lift signal (DESIGN.md › Lift signal). */}
      {/* Blade line: runs to the middle of the active phase; the tip glints. */}
      <div className="pkb-lift-signal" aria-hidden="true">
        <span style={{ transform: `translateX(${((current + 0.5) / PHASES.length - 1) * 100}%)` }} />
      </div>
      <div className="p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-wrap items-center gap-x-2 text-sm">
          <Shuriken spinning className="h-4 w-4 shrink-0 text-accent-text" />
          <span className="font-semibold">Lifting</span>
          <span key={current} className="pkb-swap font-medium text-accent-text">
            {current === 0 ? "queued" : `${PHASES[current][1]} phase`}
          </span>
          <span className="tabular font-mono text-dense text-fg-muted">
            {lift.state}
            {lift.progress?.round ? ` · round ${lift.progress.round}` : ""}
            {lift.progress?.seq ? ` · event ${lift.progress.seq}` : ""}
          </span>
        </div>
        <div className="flex items-center gap-3">
          <span className="font-mono text-xs text-fg-2" aria-label="Elapsed time against the timeout">
            {started ? `${elapsed}s / ${timeout}s` : `timeout ${timeout}s`}
          </span>
          <button
            onClick={cancel}
            disabled={cancelling || lift.state === "cancelling" || lift.state === "importing"}
            className="pkb-press rounded-md border border-line-strong bg-bg-2 px-3 py-1 text-xs text-fg-1 hover:border-err/60 hover:text-err disabled:opacity-50"
          >
            {lift.state === "cancelling" ? "Cancelling…" : "Cancel lift"}
          </button>
        </div>
      </div>
      <ol className="mt-4 grid grid-cols-4 gap-2 sm:grid-cols-8" aria-label="Lift phases">
        {PHASES.map(([id, label], i) => {
          const state = i < current ? "done" : i === current ? "active" : "todo";
          return (
            <li key={id} className="min-w-0">
              {/* Tint slashes in when a phase starts; the fill slashes over it when it ends. */}
              <div className="pkb-phase" data-state={state}>
                <i className="pkb-phase-tint" />
                <i className="pkb-phase-fill" />
              </div>
              <div
                className={`mt-1.5 truncate text-label ${
                  state === "active" ? "font-semibold text-fg-0" : state === "done" ? "text-fg-2" : "text-fg-faint"
                }`}
                title={label}
              >
                {label}
                <span className="sr-only"> ({state})</span>
              </div>
            </li>
          );
        })}
      </ol>
      {started && (
        <div className="mt-4 h-px w-full overflow-hidden bg-line-strong" aria-hidden="true">
          {/* Elapsed share of the timeout: scaleX, so the per-second tick never relayouts. */}
          <div
            className="h-full origin-left bg-warn/80 transition-transform duration-1000 ease-linear motion-reduce:transition-none"
            style={{ transform: `scaleX(${Math.min(1, elapsed / timeout)})` }}
          />
        </div>
      )}
      </div>
    </div>
  );
}
