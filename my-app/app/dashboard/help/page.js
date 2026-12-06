export default function HelpPage() {
  return (
    <div className="px-6 py-6 lg:px-8">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold">Help & Docs</h1>
        <p className="mt-2 text-sm text-fg-2">
          Workflow guidance for lifting binaries to readable code.
        </p>
      </div>

      <div className="space-y-4">
        <section className="rounded-lg border border-line bg-bg-1 p-6">
          <h2 className="text-base font-semibold">Supported Input</h2>
          <p className="mt-2 text-sm text-fg-1">
            Portable Executable files (`.exe`, `.dll`) for x86/x64 architecture. Lifting to LLVM IR is x64 (PE32+) only.
          </p>
        </section>

        <section className="rounded-lg border border-line bg-bg-1 p-6">
          <h2 className="text-base font-semibold">Recommended Flow</h2>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-fg-1">
            <li>Go to New Analysis and upload the target binary.</li>
            <li>Open My Jobs to monitor status transitions.</li>
            <li>Open a job detail page and download the output artifact.</li>
          </ol>
        </section>

        <section className="rounded-lg border border-line bg-bg-1 p-6">
          <h2 className="text-base font-semibold">Notes</h2>
          <p className="mt-2 text-sm text-fg-1">
            This UI currently provides workflow scaffolding. Connect upload, queue,
            and download APIs to activate full processing.
          </p>
        </section>
      </div>
    </div>
  );
}

