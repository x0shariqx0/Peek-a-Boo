// Artifact allowlist and download headers (LIFTER_INTEGRATION_SPEC.md 6.3, D5).
// Relative imports only: node --test loads this file directly.

export const ARTIFACTS = {
  "clean.ll.zst": { contentType: "application/zstd", maxBytes: 512 * 1024 * 1024 },
  "opt.ll.zst": { contentType: "application/zstd", maxBytes: 512 * 1024 * 1024 },
  "lifted.obj": { contentType: "application/octet-stream", maxBytes: 256 * 1024 * 1024 },
  "report.json": { contentType: "application/json", maxBytes: 64 * 1024 * 1024 },
  "exports.def": { contentType: "text/plain; charset=utf-8", maxBytes: 4 * 1024 * 1024 },
  "lift.log": { contentType: "text/plain; charset=utf-8", maxBytes: 17 * 1024 * 1024 },
  // Harness kit (PLAN_WEB_HARNESS.md W3): facts and commands, and the downloadable kit.
  "build.json": { contentType: "application/json", maxBytes: 16 * 1024 * 1024 },
  "harness-kit.zip": { contentType: "application/zip", maxBytes: 256 * 1024 * 1024 },
};

export function isArtifactName(name) {
  return typeof name === "string" && Object.prototype.hasOwnProperty.call(ARTIFACTS, name);
}

/** The original file name without its extension, reduced to a safe stem. */
export function sanitizeStem(filename) {
  const base = String(filename || "")
    .replace(/\\/g, "/")
    .split("/")
    .pop();
  const stem = base.replace(/\.[^.]*$/, "");
  const cleaned = stem
    .normalize("NFKC")
    .replace(/[\u0000-\u001f\u007f"\\/:*?<>|;]/g, "_")
    .replace(/^\.+/, "")
    .slice(0, 100)
    .trim();
  return cleaned || "binary";
}

function rfc5987(value) {
  return encodeURIComponent(value).replace(
    /['()*]/g,
    (c) => `%${c.charCodeAt(0).toString(16).toUpperCase()}`
  );
}

/**
 * Content-Disposition for a download: an ASCII-only fallback `filename` and an
 * RFC 5987 `filename*`. No quote, CR or LF from the name can reach the header.
 */
export function contentDisposition(filename) {
  const name = String(filename || "download");
  const ascii = name.replace(/[^\x20-\x7e]/g, "_").replace(/["\\]/g, "_");
  return `attachment; filename="${ascii}"; filename*=UTF-8''${rfc5987(name)}`;
}

/** `<sanitized original stem>.<artifact name>` */
export function artifactDownloadName(originalFilename, artifactName) {
  return `${sanitizeStem(originalFilename)}.${artifactName}`;
}
