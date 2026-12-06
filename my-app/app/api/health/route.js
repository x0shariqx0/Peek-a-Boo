import { NextResponse } from "next/server";
import { getDb } from "@/lib/database/mongodb";
import { getSessionUser } from "@/lib/session/index";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Liveness for probes: anonymous callers get only the status (S10). Admins
 * also get timings and memory. Database errors are logged, never returned.
 */
export async function GET() {
  const startTime = Date.now();
  let dbStatus = "down";
  let dbLatencyMs = null;

  try {
    const db = await getDb();
    const pingStart = Date.now();
    await db.command({ ping: 1 });
    dbLatencyMs = Date.now() - pingStart;
    dbStatus = "up";
  } catch (err) {
    console.error("[health] database check failed:", err?.message);
  }

  const isHealthy = dbStatus === "up";
  const headers = { "Cache-Control": "no-store, no-cache, must-revalidate" };
  const status = isHealthy ? 200 : 503;

  const user = isHealthy ? await getSessionUser() : null;
  if (user?.role !== "admin") {
    return NextResponse.json({ status: isHealthy ? "healthy" : "unhealthy" }, { status, headers });
  }

  const memoryUsage = process.memoryUsage();
  const payload = {
    status: "healthy",
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    durationMs: Date.now() - startTime,
    checks: {
      database: {
        status: dbStatus,
        latencyMs: dbLatencyMs,
      },
      memory: {
        heapUsedMB: Math.round((memoryUsage.heapUsed / 1024 / 1024) * 100) / 100,
        heapTotalMB: Math.round((memoryUsage.heapTotal / 1024 / 1024) * 100) / 100,
        rssMB: Math.round((memoryUsage.rss / 1024 / 1024) * 100) / 100,
      },
    },
  };

  return NextResponse.json(payload, { status, headers });
}
