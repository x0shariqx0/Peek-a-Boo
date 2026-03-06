"use client";

export default function NewAnalysisPage() {
  return (
    <div className="px-8 py-10">
      <div className="mb-8">
        <h2 className="text-3xl font-bold tracking-wide">New Analysis</h2>
        <p className="mt-2 text-sm text-gray-400">
          Upload obfuscated PE binaries and start analysis.
        </p>
      </div>

      <div className="rounded-lg border border-red-600 bg-gradient-to-b from-black to-zinc-900 p-8">
        <h3 className="text-xl font-semibold">Upload Binary File</h3>
        <p className="mb-6 mt-2 text-sm text-gray-400">
          Supported formats: x86 or x64 `.exe` | Max file size: 20MB
        </p>

        <label
          htmlFor="file-upload"
          className="flex cursor-pointer flex-col items-center justify-center rounded-md border-2 border-dashed border-red-600 p-10 transition hover:bg-red-600/10"
        >
          <span className="text-lg font-medium text-red-500">
            Click to upload or drag and drop
          </span>
          <span className="mt-2 text-xs text-gray-500">
            Backend upload endpoint can be connected here next.
          </span>
          <input id="file-upload" type="file" accept=".exe" className="hidden" />
        </label>

        <div className="mt-6 flex justify-end">
          <button className="rounded bg-red-600 px-6 py-2 font-medium hover:bg-red-700">
            Analyze Binary
          </button>
        </div>
      </div>
    </div>
  );
}
