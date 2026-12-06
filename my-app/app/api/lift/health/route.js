import { getSessionUser } from "@/lib/session/index";
import { apiError, apiSuccess } from "@/lib/api/response";
import { engineHealth } from "@/lib/lift/engine";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/** Lifter availability for the UI: COFF output support and lifter version. */
export async function GET() {
  const user = await getSessionUser();
  if (!user) return apiError("Unauthorized.", 401, "UNAUTHORIZED");
  const health = await engineHealth();
  if (!health) return apiSuccess({ available: false, coff: false, lifter: null });
  const lifter = health.lifter || {};
  return apiSuccess({
    available: Boolean(lifter.healthy),
    coff: Boolean(health.coff),
    lifter: {
      commit: lifter.commit ? String(lifter.commit).slice(0, 12) : null,
      binarySha256: lifter.binary_sha256 || null,
      llvm: lifter.llvm_installed || lifter.llvm_package || null,
    },
  });
}
