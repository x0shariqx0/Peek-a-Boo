import Link from "next/link";

const shortcuts = [
  {
    href: "/dashboard/new-analysis",
    title: "Start New Analysis",
    description: "Upload an executable and submit it for de-obfuscation.",
  },
  {
    href: "/dashboard/jobs",
    title: "Track My Jobs",
    description: "View queued, processing, completed, and failed analysis jobs.",
  },
  {
    href: "/dashboard/help",
    title: "Read Usage Guide",
    description: "Check supported formats, limits, and recommended workflow.",
  },
];

export default function DashboardPage() {
  return (
    <div className="px-8 py-10">
      <div className="mb-8">
        <h2 className="text-3xl font-bold tracking-wide">Dashboard Overview</h2>
        <p className="mt-2 text-sm text-gray-400">
          Remove binary obfuscation and manage your analysis jobs from one place.
        </p>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-lg border border-red-600 bg-gradient-to-b from-black to-zinc-900 p-5">
          <p className="text-xs uppercase tracking-widest text-gray-400">Total Jobs</p>
          <p className="mt-2 text-3xl font-semibold text-red-400">0</p>
          <p className="mt-1 text-xs text-gray-500">Connect backend jobs API to populate</p>
        </div>
        <div className="rounded-lg border border-red-600 bg-gradient-to-b from-black to-zinc-900 p-5">
          <p className="text-xs uppercase tracking-widest text-gray-400">Completed</p>
          <p className="mt-2 text-3xl font-semibold text-green-400">0</p>
          <p className="mt-1 text-xs text-gray-500">Processed binaries available for download</p>
        </div>
        <div className="rounded-lg border border-red-600 bg-gradient-to-b from-black to-zinc-900 p-5">
          <p className="text-xs uppercase tracking-widest text-gray-400">In Queue</p>
          <p className="mt-2 text-3xl font-semibold text-yellow-400">0</p>
          <p className="mt-1 text-xs text-gray-500">Awaiting worker execution</p>
        </div>
      </div>

      <div className="mt-8 rounded-lg border border-red-600 bg-gradient-to-b from-black to-zinc-900 p-6">
        <h3 className="text-lg font-semibold">Quick Navigation</h3>
        <div className="mt-4 grid gap-4 md:grid-cols-3">
          {shortcuts.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="rounded border border-zinc-800 bg-zinc-950 p-4 transition hover:border-red-600/70 hover:bg-red-600/5"
            >
              <p className="font-medium text-red-300">{item.title}</p>
              <p className="mt-1 text-sm text-gray-400">{item.description}</p>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
