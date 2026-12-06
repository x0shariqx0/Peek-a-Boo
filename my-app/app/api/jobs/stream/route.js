import { isFamilyActive } from "@/lib/auth/sessions";
import { getRequestUser } from "@/lib/session/index";
import { listJobsByUser } from "@/lib/jobs/store";
import { resumeLiftPollers } from "@/lib/jobs/lift";
import { diffLiftProgress } from "@/lib/lift/progress";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
  const user = await getRequestUser(request);
  if (!user) {
    return new Response(JSON.stringify({ error: "Invalid or expired session" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const userId = user.id;
  resumeLiftPollers();
  const encoder = new TextEncoder();

  let isClosed = false;
  let pollInterval = null;
  let keepAliveInterval = null;
  let sessionInterval = null;

  const stream = new ReadableStream({
    async start(controller) {
      function sendEvent(event, data) {
        if (isClosed) return;
        try {
          const payloadString = `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
          controller.enqueue(encoder.encode(payloadString));
        } catch {
          cleanup();
        }
      }

      function sendComment(comment) {
        if (isClosed) return;
        try {
          controller.enqueue(encoder.encode(`: ${comment}\n\n`));
        } catch {
          cleanup();
        }
      }

      function cleanup() {
        if (isClosed) return;
        isClosed = true;
        if (pollInterval) {
          clearInterval(pollInterval);
          pollInterval = null;
        }
        if (keepAliveInterval) {
          clearInterval(keepAliveInterval);
          keepAliveInterval = null;
        }
        if (sessionInterval) {
          clearInterval(sessionInterval);
          sessionInterval = null;
        }
        try {
          controller.close();
        } catch {
          // Stream already closed or cancelled
        }
      }

      request.signal.addEventListener("abort", cleanup);

      // Send initial connection handshake
      sendEvent("connected", {
        timestamp: new Date().toISOString(),
        userId,
      });

      // Track last-known statuses to emit only actual state transitions
      const lastKnownStatuses = new Map();
      // Last lift progress sent per job (lift-progress events)
      const lastLiftProgress = new Map();

      const checkJobs = async () => {
        if (isClosed) return;
        try {
          const jobs = await listJobsByUser(userId);
          const changedJobs = [];

          for (const job of jobs) {
            const prevStatus = lastKnownStatuses.get(job.id);
            if (prevStatus === undefined || prevStatus !== job.status) {
              changedJobs.push({
                id: job.id,
                status: job.status,
                originalFilename: job.originalFilename,
                updatedAt: job.updatedAt,
                error: job.error,
              });
              lastKnownStatuses.set(job.id, job.status);
            }
          }

          for (const progress of diffLiftProgress(lastLiftProgress, jobs)) {
            sendEvent("lift-progress", progress);
          }

          if (changedJobs.length > 0) {
            sendEvent("job_update", {
              timestamp: new Date().toISOString(),
              jobs: changedJobs,
              totalJobs: jobs.length,
            });
          }
        } catch (err) {
          console.error("[jobs/stream] poll failed:", err?.message);
          sendComment("error: db_poll_failed");
        }
      };

      await checkJobs();

      pollInterval = setInterval(checkJobs, 3000);
      keepAliveInterval = setInterval(() => {
        sendComment("keepalive");
      }, 15000);
      // S2: the stream outlives the access token. End it when the session
      // ends (logout, revoke-all, password change); EventSource reconnects
      // with the current cookie if the session is still valid.
      sessionInterval = setInterval(async () => {
        try {
          if (!(await isFamilyActive(user.sid, userId))) cleanup();
        } catch {
          // Keep the stream on a transient database error.
        }
      }, 30000);
    },
    cancel() {
      isClosed = true;
      if (pollInterval) {
        clearInterval(pollInterval);
        pollInterval = null;
      }
      if (keepAliveInterval) {
        clearInterval(keepAliveInterval);
        keepAliveInterval = null;
      }
      if (sessionInterval) {
        clearInterval(sessionInterval);
        sessionInterval = null;
      }
    },
  });

  return new Response(stream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-cache, no-transform",
      Connection: "keep-alive",
      "X-Accel-Buffering": "no",
    },
  });
}

