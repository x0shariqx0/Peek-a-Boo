import { NextResponse } from "next/server";
import { getDb } from "@/lib/database/mongodb";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const startTime = Date.now();
  let dbStatus = "down";
  let dbLatencyMs = null;
  let dbError = null;

  try {
    const db = await getDb();
    const pingStart = Date.now();
    await db.command({ ping: 1 });
    dbLatencyMs = Date.now() - pingStart;
    dbStatus = "up";
  } catch (err) {
    dbError = err instanceof Error ? err.message : "Database connection failed";
  }

  const memoryUsage = process.memoryUsage();
  const isHealthy = dbStatus === "up";

  const payload = {
    status: isHealthy ? "healthy" : "unhealthy",
    uptimeSeconds: Math.floor(process.uptime()),
    timestamp: new Date().toISOString(),
    durationMs: Date.now() - startTime,
    checks: {
      database: {
        status: dbStatus,
        latencyMs: dbLatencyMs,
        ...(dbError ? { error: dbError } : {}),
      },
      memory: {
        heapUsedMB: Math.round((memoryUsage.heapUsed / 1024 / 1024) * 100) / 100,
        heapTotalMB: Math.round((memoryUsage.heapTotal / 1024 / 1024) * 100) / 100,
        rssMB: Math.round((memoryUsage.rss / 1024 / 1024) * 100) / 100,
      },
    },
  };

  return NextResponse.json(payload, {
    status: isHealthy ? 200 : 503,
    headers: {
      "Cache-Control": "no-store, no-cache, must-revalidate",
    },
  });
}

