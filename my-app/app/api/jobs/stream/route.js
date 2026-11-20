import { AUTH_COOKIE_NAME, verifyJwt } from "@/lib/auth/index";
import { listJobsByUser } from "@/lib/jobs/store";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request) {
  const token =
    request.cookies.get(AUTH_COOKIE_NAME)?.value ||
    request.headers.get("authorization")?.replace(/^Bearer\s+/i, "");

  if (!token) {
    return new Response(JSON.stringify({ error: "Unauthorized" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const payload = verifyJwt(token);
  if (!payload?.sub) {
    return new Response(JSON.stringify({ error: "Invalid or expired session" }), {
      status: 401,
      headers: { "Content-Type": "application/json" },
    });
  }

  const userId = payload.sub;
  const encoder = new TextEncoder();

  let isClosed = false;
  let pollInterval = null;
  let keepAliveInterval = null;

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

          if (changedJobs.length > 0) {
            sendEvent("job_update", {
              timestamp: new Date().toISOString(),
              jobs: changedJobs,
              totalJobs: jobs.length,
            });
          }
        } catch (err) {
          sendComment(`error: ${err?.message || "db_poll_failed"}`);
        }
      };

      await checkJobs();

      pollInterval = setInterval(checkJobs, 3000);
      keepAliveInterval = setInterval(() => {
        sendComment("keepalive");
      }, 15000);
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

