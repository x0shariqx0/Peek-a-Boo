// Read-only mirror of the engine's argv tables (orchestrator/lift_args.py),
// used for the "effective command" preview in the New Analysis page. The
// preview is never sent: the engine builds argv itself.
import { liftOptionsSchema } from "./options-schema.js";

export const BASIC_SWITCHES = [
  "--deobfuscate",
  "--resolve-targets",
  "--refine-signatures",
  "--ipcp",
  "--resolve-exceptions",
];

export const PROFILES = {
  standard: { switches: BASIC_SWITCHES, maxIterations: 10 },
  fast: {
    switches: BASIC_SWITCHES.filter((s) => s !== "--resolve-targets" && s !== "--ipcp"),
    maxIterations: 10,
  },
  thorough: { switches: BASIC_SWITCHES, maxIterations: 20 },
};

// [field, flag, kind]
export const ADVANCED_FLAGS = [
  ["max_iterations", "--max-iterations", "int"],
  ["crt_boundary", "--crt-boundary", "str"],
  ["crt_startup", "--crt-startup", "str"],
  ["check_image_addresses", "--check-image-addresses", "str"],
  ["strict_semantics", "--strict-semantics", "bool"],
  ["vector_returns", "--vector-returns", "bool"],
  ["translate_indirect_calls", "--translate-indirect-calls", "bool"],
  ["ipcp_closed_world", "--ipcp-closed-world", "bool"],
  ["no_abi", "--no-abi", "bool"],
  ["event_detail", "--event-detail", "str"],
];

export const DIAGNOSTIC_FLAGS = [
  ["all_functions", "--all-functions", "bool"],
  ["min_func_size", "--min-func-size", "int"],
  ["deobf_section", "--deobf-section", "str"],
  ["block_lift", "--block-lift", "bool"],
  ["signature_solver", "--signature-solver", "str"],
  ["verify_each", "--verify-each", "bool"],
  ["time_passes", "--pkb-time-passes", "bool"],
  ["semantics_overlay", "--semantics-overlay", "bool"],
];

function defaults(group) {
  const props = liftOptionsSchema.properties[group]?.properties || {};
  return Object.fromEntries(
    Object.entries(props)
      .filter(([, p]) => "default" in p)
      .map(([k, p]) => [k, p.default])
  );
}

function render(flag, kind, value) {
  if (kind === "bool") return value ? flag : `${flag}=false`;
  return `${flag}=${value}`;
}

/**
 * Effective pkb-lift command for the options, as the engine would build it.
 * `root` is "dll", a VA string, or null when the engine resolves it (auto/main).
 */
export function buildCommandPreview(options = {}, { isDll = false, root = null } = {}) {
  const profile = options.profile || "standard";
  const argv = ["pkb-lift", "input.bin"];
  if (isDll) argv.push("--dll");
  else argv.push(`--va=${root || "<resolved by the engine>"}`);
  argv.push(...PROFILES[profile].switches);

  const adv = { ...defaults("advanced"), ...(options.advanced || {}) };
  if (adv.max_iterations === undefined) adv.max_iterations = PROFILES[profile].maxIterations;
  for (const [field, flag, kind] of ADVANCED_FLAGS) argv.push(render(flag, kind, adv[field]));

  if (options.diagnostics) {
    const d = { ...defaults("diagnostics"), ...options.diagnostics };
    for (const [field, flag, kind] of DIAGNOSTIC_FLAGS) {
      if (field === "min_func_size" && !(d.all_functions || d.deobf_section)) continue;
      if (field === "deobf_section" && !d.deobf_section) continue;
      argv.push(render(flag, kind, d[field]));
    }
  }
  argv.push("-o", "out/clean.ll", "--report", "out/report.json", "--event-jsonl", "out/events.jsonl");
  if (isDll) argv.push("--emit-def", "out/exports.def");
  return argv;
}
