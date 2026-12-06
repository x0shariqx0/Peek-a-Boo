// Optional lift uploads (LIFTER_INTEGRATION_SPEC.md 3.2, 7.1). The engine
// checks them again. Relative imports only: node --test loads this file directly.

export const MAX_HINTS_BYTES = 5 * 1024 * 1024;
export const MAX_EXTERN_MAP_BYTES = 256 * 1024;
export const EXTERN_MAP_LINE_RE = /^(0x)?[0-9a-fA-F]{1,16} [A-Za-z_?@$][A-Za-z0-9_?@$]{0,255}$/;

/** @returns {string|null} an error message, or null when the hints trace is valid */
export function checkHints(text, size) {
  if (size > MAX_HINTS_BYTES) return "Hints trace is larger than 5 MB.";
  const lines = text.split(/\r?\n/).filter((l) => l.trim());
  for (let i = 0; i < lines.length; i += 1) {
    try {
      JSON.parse(lines[i]);
    } catch {
      return `Hints trace line ${i + 1} is not JSON.`;
    }
  }
  return null;
}

/** @returns {string|null} an error message, or null when the extern map is valid */
export function checkExternMap(text, size) {
  if (size > MAX_EXTERN_MAP_BYTES) return "Extern map is larger than 256 KB.";
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
  for (let i = 0; i < lines.length; i += 1) {
    if (!EXTERN_MAP_LINE_RE.test(lines[i])) {
      return `Extern map line ${i + 1} is not "<hex va> <symbol>".`;
    }
  }
  return null;
}
