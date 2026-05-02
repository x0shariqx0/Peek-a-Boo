"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

function statusClass(status) {
  if (status === "completed") return "text-green-400";
  if (status === "failed") return "text-red-400";
  if (status === "processing") return "text-yellow-400";
  return "text-gray-300";
}

export default function JobsPage() {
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

  return (
    <div className="px-8 py-10">
      <div className="mb-8">
        <h2 className="text-3xl font-bold tracking-wide">My Jobs</h2>
        <p className="mt-2 text-sm text-gray-400">
          Track every submitted binary analysis task.
        </p>
      </div>

      <div className="overflow-hidden rounded-lg border border-red-600 bg-gradient-to-b from-black to-zinc-900">
        {isLoading ? (
          <p className="px-4 py-4 text-sm text-gray-400">Loading jobs...</p>
        ) : error ? (
          <p className="px-4 py-4 text-sm text-red-400">{error}</p>
        ) : jobs.length === 0 ? (
          <p className="px-4 py-4 text-sm text-gray-400">
            No jobs yet. Submit one from New Analysis.
          </p>
        ) : (
          <table className="w-full text-left text-sm">
            <thead className="border-b border-zinc-800 bg-zinc-950/80 text-gray-300">
              <tr>
                <th className="px-4 py-3">Job ID</th>
                <th className="px-4 py-3">File</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3">Created At</th>
              </tr>
            </thead>
            <tbody>
              {jobs.map((job) => (
                <tr key={job.id} className="border-b border-zinc-900 text-gray-200">
                  <td className="px-4 py-3">
                    <Link
                      href={`/dashboard/jobs/${job.id}`}
                      className="text-red-300 hover:text-red-200 hover:underline"
                    >
                      {job.id}
                    </Link>
                  </td>
                  <td className="px-4 py-3">{job.originalFilename}</td>
                  <td className={`px-4 py-3 font-medium ${statusClass(job.status)}`}>
                    {job.status}
                  </td>
                  <td className="px-4 py-3">
                    {new Date(job.createdAt).toLocaleString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

