"use client";

function fmtSize(n) {
  if (n == null) return "–";
  if (n > 1024 * 1024) return `${(n / 1024 / 1024).toFixed(2)} MB`;
  if (n > 1024) return `${(n / 1024).toFixed(1)} KB`;
  return `${n} B`;
}

const NOTES = {
  "clean.ll.zst": "LLVM 21 textual IR (zstd). Decompress with `zstd -d`.",
  "opt.ll.zst": "IR after opt-21 -passes=verify,default<O3> (zstd).",
  "lifted.obj": "COFF object (clang-21 -target x86_64-pc-windows-msvc). The Harness tab gives the link and run commands.",
  "report.json": "Per-function signatures, externals, CRT decision (schema version 1).",
  "exports.def": "Linker module definition for the lifted DLL.",
  "lift.log": "Lifter diagnostics (stdout and stderr, capped at 16 MB).",
  "harness-kit.zip": "Harness sources, build.ps1 / build.sh, lifted.obj and clean.ll: build and run on Windows x64 (see the Harness tab).",
  "build.json": "Facts and generated build commands for the harness kit (schema pkb-lift-build v1).",
};

/** Lift artifacts with size, sha256 and download, plus the triage report. */
export function ArtifactsTab({ job }) {
  const artifacts = job.lift?.artifacts || [];
  return (
    <div className="space-y-4">
      <div className="pkb-reveal overflow-x-auto rounded-lg border border-line bg-bg-1">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-line bg-bg-2 text-left text-label uppercase tracking-label text-fg-muted">
              <th className="px-4 py-2 font-semibold">Artifact</th>
              <th className="px-4 py-2 text-right font-semibold">Size</th>
              <th className="px-4 py-2 font-semibold">SHA-256</th>
              <th className="px-4 py-2" />
            </tr>
          </thead>
          <tbody>
            {artifacts.map((a) => (
              <tr key={a.name} className="pkb-row border-b border-line align-top last:border-b-0">
                <td className="px-4 py-2">
                  <div className="font-mono">{a.name}</div>
                  <div className="text-xs text-fg-muted">{NOTES[a.name]}</div>
                </td>
                <td className="tabular whitespace-nowrap px-4 py-2 text-right font-mono">{fmtSize(a.size)}</td>
                <td className="min-w-[16rem] break-all px-4 py-2 font-mono text-xs text-fg-muted">{a.sha256}</td>
                <td className="px-4 py-2 text-right">
                  <a
                    href={`/api/jobs/${job.id}/artifacts/${encodeURIComponent(a.name)}`}
                    className="pkb-press inline-block rounded-md border border-line-strong bg-bg-2 px-3 py-1 text-xs text-fg-0 hover:bg-bg-hover"
                    download
                  >
                    Download
                  </a>
                </td>
              </tr>
            ))}
            {job.hasReport && (
              <tr className="pkb-row border-b border-line last:border-b-0">
                <td className="px-4 py-2">
                  <div className="font-mono">triage-report.json</div>
                  <div className="text-xs text-fg-muted">capa, DIE, PE headers and strings.</div>
                </td>
                <td className="px-4 py-2 text-right font-mono">–</td>
                <td className="px-4 py-2" />
                <td className="px-4 py-2 text-right">
                  <a href={`/api/jobs/${job.id}/report?download=1`} className="pkb-press inline-block rounded-md border border-line-strong bg-bg-2 px-3 py-1 text-xs text-fg-0 hover:bg-bg-hover">
                    Download
                  </a>
                </td>
              </tr>
            )}
            {!artifacts.length && !job.hasReport && (
              <tr>
                <td colSpan={4} className="px-4 py-6 text-center text-sm text-fg-muted">
                  No artifacts yet.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
