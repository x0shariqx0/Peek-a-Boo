export default function HelpPage() {
  return (
    <div className="px-8 py-10">
      <div className="mb-8">
        <h2 className="text-3xl font-bold tracking-wide">Help & Docs</h2>
        <p className="mt-2 text-sm text-gray-400">
          Workflow guidance for secure binary de-obfuscation.
        </p>
      </div>

      <div className="space-y-4">
        <section className="rounded-lg border border-red-600 bg-gradient-to-b from-black to-zinc-900 p-6">
          <h3 className="text-lg font-semibold">Supported Input</h3>
          <p className="mt-2 text-sm text-gray-300">
            Portable Executable files (`.exe`, `.dll`) for x86/x64 architecture.
          </p>
        </section>

        <section className="rounded-lg border border-red-600 bg-gradient-to-b from-black to-zinc-900 p-6">
          <h3 className="text-lg font-semibold">Recommended Flow</h3>
          <ol className="mt-2 list-decimal space-y-1 pl-5 text-sm text-gray-300">
            <li>Go to New Analysis and upload the target binary.</li>
            <li>Open My Jobs to monitor status transitions.</li>
            <li>Open a job detail page and download the output artifact.</li>
          </ol>
        </section>

        <section className="rounded-lg border border-red-600 bg-gradient-to-b from-black to-zinc-900 p-6">
          <h3 className="text-lg font-semibold">Notes</h3>
          <p className="mt-2 text-sm text-gray-300">
            This UI currently provides workflow scaffolding. Connect upload, queue,
            and download APIs to activate full processing.
          </p>
        </section>
      </div>
    </div>
  );
}

