// Lift progress for the SSE stream (LIFTER_INTEGRATION_SPEC.md 6.4).
// Relative imports only: node --test loads this file directly.

export const ACTIVE_LIFT_STATES = new Set(["queued", "submitting", "running", "cancelling", "importing"]);
export const TERMINAL_LIFT_STATES = new Set(["completed", "failed", "cancelled", "rejected"]);

function progressKey(lift) {
  const p = lift.progress || {};
  return [lift.state, p.phase ?? "", p.round ?? "", p.seq ?? ""].join("|");
}

/**
 * Compare the jobs' lift progress with the last values sent on this stream.
 * Updates `seen` in place and returns the `lift-progress` payloads to emit.
 * @param {Map<string,string>} seen job id -> last progress key
 * @param {{id: string, lift?: object}[]} jobs
 */
export function diffLiftProgress(seen, jobs) {
  const events = [];
  for (const job of jobs) {
    const lift = job.lift;
    if (!lift || !lift.requested) continue;
    const key = progressKey(lift);
    if (seen.get(job.id) === key) continue;
    // Only active lifts, plus the transition into a terminal state.
    if (!ACTIVE_LIFT_STATES.has(lift.state) && !seen.has(job.id)) {
      seen.set(job.id, key);
      continue;
    }
    seen.set(job.id, key);
    events.push({
      id: job.id,
      state: lift.state,
      phase: lift.progress?.phase ?? null,
      round: lift.progress?.round ?? null,
      seq: lift.progress?.seq ?? null,
    });
  }
  return events;
}
