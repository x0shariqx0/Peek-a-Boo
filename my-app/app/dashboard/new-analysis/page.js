"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

export default function NewAnalysisPage() {
  const router = useRouter();
  const [file, setFile] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState("");

  const handleFileChange = (event) => {
    const selectedFile = event.target.files?.[0];
    setFile(selectedFile || null);
    setError("");
    if (selectedFile) {
      toast.info(`Selected file: ${selectedFile.name} (${(selectedFile.size / 1024 / 1024).toFixed(2)} MB)`);
    }
  };

  const handleSubmit = async () => {
    if (!file) {
      const msg = "Please select a binary file (.exe or .dll).";
      setError(msg);
      toast.error(msg);
      return;
    }

    setIsSubmitting(true);
    setError("");
    const toastId = toast.loading("Uploading binary and initiating analysis...");

    try {
      const formData = new FormData();
      formData.append("binary", file);

      const response = await fetch("/api/jobs", {
        method: "POST",
        body: formData,
      });
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data?.error?.message || data?.message || "Failed to submit job.");
      }

      toast.success("Job submitted successfully! Redirecting to report...", { id: toastId });
      const jobId = data?.job?.id || data?.data?.job?.id;
      router.push(`/dashboard/jobs/${jobId}`);
    } catch (err) {
      const errorMsg = err.message || "Failed to submit job.";
      setError(errorMsg);
      toast.error(errorMsg, { id: toastId });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="px-8 py-10">
      <div className="mb-8">
        <h2 className="text-3xl font-bold tracking-wide">New Analysis</h2>
        <p className="mt-2 text-sm text-gray-400">
          Upload obfuscated PE binaries and start analysis.
        </p>
      </div>

      <div className="rounded-lg border border-red-600 bg-gradient-to-b from-black to-zinc-900 p-8 shadow-2xl">
        <h3 className="text-xl font-semibold">Upload Binary File</h3>
        <p className="mb-6 mt-2 text-sm text-gray-400">
          Supported formats: x86 or x64 `.exe` `.dll` | Max file size: 20MB
        </p>

        <label
          htmlFor="file-upload"
          className="flex cursor-pointer flex-col items-center justify-center rounded-md border-2 border-dashed border-red-600 p-10 transition hover:bg-red-600/10"
        >
          <span className="text-lg font-medium text-red-500">
            Click to upload or drag and drop
          </span>
          <span className="mt-2 text-xs text-gray-500 font-mono">
            {file ? `Selected: ${file.name}` : "No file selected yet."}
          </span>
          <input
            id="file-upload"
            type="file"
            accept=".exe,.dll"
            className="hidden"
            onChange={handleFileChange}
          />
        </label>

        {error && (
          <div className="mt-4 rounded border border-red-800 bg-red-950/40 p-2.5 text-xs text-red-300">
            {error}
          </div>
        )}

        <div className="mt-6 flex justify-end">
          <button
            onClick={handleSubmit}
            disabled={isSubmitting}
            className="rounded bg-red-600 px-6 py-2 font-medium hover:bg-red-700 disabled:opacity-60 transition-colors cursor-pointer"
          >
            {isSubmitting ? "Submitting..." : "Analyze Binary"}
          </button>
        </div>
      </div>
    </div>
  );
}
