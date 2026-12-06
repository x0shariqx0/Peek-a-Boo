"use client";

import { useEffect, useState, useRef, useCallback } from "react";
import { refreshSession } from "@/lib/api/fetcher";
import { useSWRConfig } from "swr";
import { toast } from "sonner";


// ── One shared stream ───────────────────────────────────────
// Every page that shows live jobs subscribes to the same EventSource. It
// opens with the first subscriber and closes a moment after the last one
// leaves, so moving between pages keeps the connection instead of opening
// a new one per route.

const CLOSE_DELAY_MS = 3000;
const subscribers = new Set();
let source = null;
let connected = false;
let lastError = null;
let retryCount = 0;
let reconnectTimer = null;
let closeTimer = null;

function broadcastStatus() {
  for (const s of subscribers) s.onStatus(connected, lastError);
}

function dispatch(kind, raw) {
  let data;
  try {
    data = JSON.parse(raw);
  } catch {
    return; // Malformed event data, safely ignore
  }
  for (const s of subscribers) s[kind](data);
}

function connect() {
  if (source) source.close();
  try {
    const es = new EventSource("/api/jobs/stream");
    source = es;
    const markOpen = () => {
      connected = true;
      lastError = null;
      retryCount = 0;
      broadcastStatus();
    };
    es.addEventListener("open", markOpen);
    es.addEventListener("connected", markOpen);
    es.addEventListener("job_update", (e) => dispatch("onUpdate", e.data));
    es.addEventListener("lift-progress", (e) => dispatch("onLiftProgress", e.data));
    es.onerror = () => {
      connected = false;
      broadcastStatus();
      es.close();
      if (source === es) source = null;
      if (!subscribers.size) return;

      // A repeated failure may be an expired access token (S2): renew
      // the session before the next attempt.
      if (retryCount >= 1) refreshSession();

      // Exponential backoff reconnection (max 15s)
      const delay = Math.min(1000 * 2 ** retryCount, 15000);
      retryCount += 1;
      reconnectTimer = setTimeout(connect, delay);
    };
  } catch (err) {
    lastError = err;
    connected = false;
    broadcastStatus();
  }
}

function disconnect() {
  clearTimeout(reconnectTimer);
  reconnectTimer = null;
  if (source) source.close();
  source = null;
  connected = false;
  retryCount = 0;
}

function subscribe(subscriber) {
  clearTimeout(closeTimer);
  closeTimer = null;
  subscribers.add(subscriber);
  if (!source && !reconnectTimer) connect();
  subscriber.onStatus(connected, lastError);
  return () => {
    subscribers.delete(subscriber);
    if (!subscribers.size) {
      closeTimer = setTimeout(() => {
        if (!subscribers.size) disconnect();
      }, CLOSE_DELAY_MS);
    }
  };
}

/**
 * Custom React hook that subscribes to the Server-Sent Events (SSE) stream
 * for live real-time job updates.
 *
 * @param {Object} options
 * @param {string} [options.jobId] - Optional specific job ID to watch
 * @param {boolean} [options.enabled=true] - Whether the stream is active
 * @param {boolean} [options.showToasts=true] - Whether to show completion toasts
 * @param {Function} [options.onUpdate] - Optional callback triggered on job updates
 * @param {Function} [options.onLiftProgress] - Optional callback for `lift-progress` events
 * @returns {{ isConnected: boolean, error: Error|null, lastUpdate: Object|null, liftProgress: Object|null }}
 */
export function useJobStream({
  jobId = null,
  enabled = true,
  showToasts = true,
  onUpdate = null,
  onLiftProgress = null,
} = {}) {
  const { mutate } = useSWRConfig();
  const [rawConnected, setRawConnected] = useState(false);
  const [error, setError] = useState(null);
  const [lastUpdate, setLastUpdate] = useState(null);
  const [liftProgress, setLiftProgress] = useState(null);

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

  const handleLiftProgress = useCallback(
    (progress) => {
      if (jobId && progress.id !== jobId) return;
      setLiftProgress(progress);
      mutate("/api/jobs");
      mutate(`/api/jobs/${progress.id}`);
      mutate(`/api/jobs/${progress.id}/lift`);
      if (typeof onLiftProgress === "function") onLiftProgress(progress);
      if (showToasts && jobId) {
        if (progress.state === "completed") {
          toast.success("Lift complete", { description: "LLVM IR is ready in the Lift tab." });
        } else if (progress.state === "failed") {
          toast.error("Lift failed", { description: "See the Lift tab for the reason." });
        } else if (progress.state === "cancelled") {
          toast.info("Lift cancelled");
        }
      }
    },
    [jobId, mutate, onLiftProgress, showToasts]
  );

  // Latest handlers, so a re-render never reconnects the stream.
  const handlersRef = useRef({ handleUpdate, handleLiftProgress });
  useEffect(() => {
    handlersRef.current = { handleUpdate, handleLiftProgress };
  });

  useEffect(() => {
    if (!enabled) return undefined;
    return subscribe({
      onUpdate: (data) => handlersRef.current.handleUpdate(data),
      onLiftProgress: (data) => handlersRef.current.handleLiftProgress(data),
      onStatus: (connected, err) => {
        setRawConnected(connected);
        setError(err);
      },
    });
  }, [enabled]);

  return { isConnected, error, lastUpdate, liftProgress };
}
