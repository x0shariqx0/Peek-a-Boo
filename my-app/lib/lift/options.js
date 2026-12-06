// zod mirror of the lift options schema (LIFTER_INTEGRATION_SPEC.md 5.2).
// The JSON Schema in ./options-schema.js (generated) is the contract; the
// tests check that this mirror accepts and rejects the same shapes. Unknown
// keys are rejected at every level. Relative imports only: node --test loads
// this file directly.
import { z } from "zod";
import { liftOptionsSchema } from "./options-schema.js";

export const VA_RE = /^0x[0-9a-fA-F]{1,16}$/;
export const CRT_BOUNDARY_RE = /^(auto|none|0x[0-9a-fA-F]{1,16})$/;
export const SECTION_RE = /^\.[A-Za-z0-9_$]{1,7}$/;
export const USER_MAX_TIMEOUT_S = 600;
export const ADMIN_MAX_TIMEOUT_S = 1800;

const entrySchema = z
  .strictObject({
    mode: z.enum(["auto", "main", "pe_entry", "va"]).optional(),
    va: z.string().regex(VA_RE, "VA must look like 0x140001000").optional(),
  })
  .superRefine((entry, ctx) => {
    if (entry.mode === "va" && entry.va === undefined) {
      ctx.addIssue({ code: "custom", path: ["va"], message: "va is required when mode is va" });
    }
    if (entry.mode !== "va" && entry.va !== undefined) {
      ctx.addIssue({ code: "custom", path: ["va"], message: "va is only allowed when mode is va" });
    }
  });

const outputsSchema = z.strictObject({
  opt_ll: z.boolean().optional(),
  coff_obj: z.boolean().optional(),
  harness_kit: z.boolean().optional(),
});

const advancedSchema = z.strictObject({
  max_iterations: z.number().int().min(1).max(50).optional(),
  crt_boundary: z.string().regex(CRT_BOUNDARY_RE, "auto, none or 0x<va>").optional(),
  crt_startup: z.enum(["auto", "on", "off"]).optional(),
  check_image_addresses: z.enum(["off", "warn", "error"]).optional(),
  strict_semantics: z.boolean().optional(),
  vector_returns: z.boolean().optional(),
  translate_indirect_calls: z.boolean().optional(),
  ipcp_closed_world: z.boolean().optional(),
  no_abi: z.boolean().optional(),
  event_detail: z.enum(["basic", "detailed"]).optional(),
  timeout_s: z.number().int().min(30).max(ADMIN_MAX_TIMEOUT_S).optional(),
});

const diagnosticsSchema = z.strictObject({
  all_functions: z.boolean().optional(),
  min_func_size: z.number().int().min(16).max(4096).optional(),
  deobf_section: z.string().regex(SECTION_RE, "a section name such as .text").nullable().optional(),
  block_lift: z.boolean().optional(),
  signature_solver: z.enum(["off", "shadow"]).optional(),
  verify_each: z.boolean().optional(),
  time_passes: z.boolean().optional(),
  semantics_overlay: z.boolean().optional(),
});

export const liftOptionsZod = z.strictObject({
  entry: entrySchema.optional(),
  profile: z.enum(["standard", "fast", "thorough"]).optional(),
  outputs: outputsSchema.optional(),
  advanced: advancedSchema.optional(),
  diagnostics: diagnosticsSchema.optional(),
});

/** The zod sub-schemas, keyed like the JSON Schema properties (for the mirror test). */
export const liftOptionsZodShape = {
  entry: entrySchema,
  outputs: outputsSchema,
  advanced: advancedSchema,
  diagnostics: diagnosticsSchema,
};

/**
 * Validate lift options for a role. Mirrors the engine's validate_options:
 * diagnostics are admin only, timeout_s is capped at 600 for users, and the
 * COFF output needs an engine built with clang-21.
 * @returns {{ok: true, value: object} | {ok: false, errors: string[]}}
 */
export function parseLiftOptions(raw, { role = "user", coffAvailable = false } = {}) {
  const parsed = liftOptionsZod.safeParse(raw ?? {});
  if (!parsed.success) {
    return {
      ok: false,
      errors: parsed.error.issues.map(
        (i) => `${i.path.length ? i.path.join(".") : "(root)"}: ${i.message}`
      ),
    };
  }
  const value = parsed.data;
  const errors = [];
  if (value.diagnostics && role !== "admin") {
    errors.push("diagnostics: admin only");
  }
  const timeout = value.advanced?.timeout_s;
  const cap = role === "admin" ? ADMIN_MAX_TIMEOUT_S : USER_MAX_TIMEOUT_S;
  if (timeout !== undefined && timeout > cap) {
    errors.push(`advanced.timeout_s: at most ${cap} for this role`);
  }
  if (value.outputs?.coff_obj && !coffAvailable) {
    errors.push("outputs.coff_obj: this engine has no clang-21");
  }
  return errors.length ? { ok: false, errors } : { ok: true, value };
}

/** Schema defaults for one options group, for forms and "Reset to defaults". */
export function schemaDefaults(group) {
  const props = liftOptionsSchema.properties[group]?.properties || {};
  const out = {};
  for (const [key, prop] of Object.entries(props)) {
    if ("default" in prop) out[key] = prop.default;
  }
  return out;
}

/** One-line help text for a field, taken from the schema description. */
export function fieldHelp(group, field) {
  return liftOptionsSchema.properties[group]?.properties?.[field]?.description || "";
}

/** Canonical JSON (sorted keys) so equal options hash equally. */
export function canonicalJson(value) {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(",")}]`;
  if (value && typeof value === "object") {
    return `{${Object.keys(value)
      .sort()
      .map((k) => `${JSON.stringify(k)}:${canonicalJson(value[k])}`)
      .join(",")}}`;
  }
  return JSON.stringify(value);
}
