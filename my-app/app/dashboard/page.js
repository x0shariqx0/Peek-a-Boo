"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

function countByStatus(jobs, status) {
  return jobs.filter((job) => job.status === status).length;
}

export default function DashboardPage() {
  const [jobs, setJobs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let isMounted = true;

    async function loadJobs() {
      try {
        const response = await fetch("/api/jobs", { cache: "no-store" });
        const data = await response.json();

        if (!response.ok) {
          throw new Error(data?.message || "Failed to load jobs.");
        }

        if (isMounted) {
          setJobs(data.jobs || []);
          setError("");
        }
      } catch (err) {
        if (isMounted) {
          setError(err.message || "Failed to load jobs.");
        }
      } finally {
        if (isMounted) {
          setIsLoading(false);
        }
      }
    }

    loadJobs();
    const interval = setInterval(loadJobs, 4000);

    return () => {
      isMounted = false;
      clearInterval(interval);
    };
  }, []);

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
          <p className="mt-2 text-3xl font-semibold text-red-400">{jobs.length}</p>
        </div>
        <div className="rounded-lg border border-red-600 bg-gradient-to-b from-black to-zinc-900 p-5">
          <p className="text-xs uppercase tracking-widest text-gray-400">Completed</p>
          <p className="mt-2 text-3xl font-semibold text-green-400">
            {countByStatus(jobs, "completed")}
          </p>
        </div>
        <div className="rounded-lg border border-red-600 bg-gradient-to-b from-black to-zinc-900 p-5">
          <p className="text-xs uppercase tracking-widest text-gray-400">In Queue</p>
          <p className="mt-2 text-3xl font-semibold text-yellow-400">
            {countByStatus(jobs, "queued") + countByStatus(jobs, "processing")}
          </p>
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

      <div className="mt-8 rounded-lg border border-red-600 bg-gradient-to-b from-black to-zinc-900 p-6">
        <h3 className="text-lg font-semibold">Recent Jobs</h3>
        {isLoading ? (
          <p className="mt-3 text-sm text-gray-400">Loading jobs...</p>
        ) : error ? (
          <p className="mt-3 text-sm text-red-400">{error}</p>
        ) : jobs.length === 0 ? (
          <p className="mt-3 text-sm text-gray-400">
            No jobs submitted yet. Start from New Analysis.
          </p>
        ) : (
          <div className="mt-3 space-y-2">
            {jobs.slice(0, 3).map((job) => (
              <Link
                key={job.id}
                href={`/dashboard/jobs/${job.id}`}
                className="block rounded border border-zinc-800 bg-zinc-950 p-3 hover:border-red-600/60"
              >
                <p className="text-sm font-medium text-red-300">{job.originalFilename}</p>
                <p className="mt-1 text-xs text-gray-400">
                  {job.status} | {new Date(job.createdAt).toLocaleString()}
                </p>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

