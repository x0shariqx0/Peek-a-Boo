"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { useSWRConfig } from "swr";
import { toast } from "sonner";

/**
 * Custom React hook that subscribes to the Server-Sent Events (SSE) stream
 * for live real-time job updates.
 *
 * @param {Object} options
 * @param {string} [options.jobId] - Optional specific job ID to watch
 * @param {boolean} [options.enabled=true] - Whether the stream is active
 * @param {boolean} [options.showToasts=true] - Whether to show completion toasts
 * @param {Function} [options.onUpdate] - Optional callback triggered on job updates
 * @returns {{ isConnected: boolean, error: Error|null, lastUpdate: Object|null }}
 */
export function useJobStream({
  jobId = null,
  enabled = true,
  showToasts = true,
  onUpdate = null,
} = {}) {
  const { mutate } = useSWRConfig();
  const [rawConnected, setRawConnected] = useState(false);
  const [error, setError] = useState(null);
  const [lastUpdate, setLastUpdate] = useState(null);
  const eventSourceRef = useRef(null);
  const reconnectTimeoutRef = useRef(null);
  const retryCountRef = useRef(0);

  const isConnected = enabled && rawConnected;

  const handleUpdate = useCallback(
    (eventData) => {
      setLastUpdate(eventData);

      // Invalidate the jobs list cache so SWR updates immediately
      mutate("/api/jobs");

      if (jobId) {
        mutate(`/api/jobs/${jobId}`);
      }

      // If user callback passed, invoke it
      if (typeof onUpdate === "function") {
        onUpdate(eventData);
      }

      // Check if any job completed or failed to show a toast
      if (showToasts && Array.isArray(eventData.jobs)) {
        for (const j of eventData.jobs) {
          if (jobId && j.id !== jobId) continue;

          if (j.status === "completed") {
            toast.success(`Analysis Complete: ${j.originalFilename}`, {
              description: `Binary processing finished successfully.`,
            });
          } else if (j.status === "failed") {
            toast.error(`Analysis Failed: ${j.originalFilename}`, {
              description: j.error || "An error occurred during analysis.",
            });
          }
        }
      }
    },
    [jobId, mutate, onUpdate, showToasts]
  );

  useEffect(() => {
    if (!enabled) {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
      return;
    }

    function connect() {
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }

      try {
        const es = new EventSource("/api/jobs/stream");
        eventSourceRef.current = es;

        es.addEventListener("open", () => {
          setRawConnected(true);
          setError(null);
          retryCountRef.current = 0;
        });

        es.addEventListener("connected", () => {
          setRawConnected(true);
        });

        es.addEventListener("job_update", (e) => {
          try {
            const data = JSON.parse(e.data);
            handleUpdate(data);
          } catch {
            // Malformed event data, safely ignore
          }
        });

        es.onerror = () => {
          setRawConnected(false);
          es.close();
          eventSourceRef.current = null;

          // Exponential backoff reconnection (max 15s)
          const delay = Math.min(1000 * 2 ** retryCountRef.current, 15000);
          retryCountRef.current += 1;

          reconnectTimeoutRef.current = setTimeout(() => {
            connect();
          }, delay);
        };
      } catch (err) {
        setError(err);
        setRawConnected(false);
      }
    }

    connect();

    return () => {
      if (reconnectTimeoutRef.current) {
        clearTimeout(reconnectTimeoutRef.current);
      }
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }
    };
  }, [enabled, handleUpdate]);

  return { isConnected, error, lastUpdate };
}
