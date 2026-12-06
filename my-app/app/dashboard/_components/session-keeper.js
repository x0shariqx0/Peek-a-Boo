"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { refreshSession } from "@/lib/api/fetcher";

// Access tokens last 15 minutes (S2). Refresh every 10 minutes while the
// dashboard is open, and when the tab comes back after a longer break, so
// requests never meet an expired token. Renders nothing.
const REFRESH_EVERY_MS = 10 * 60 * 1000;

export default function SessionKeeper() {
  const router = useRouter();
  useEffect(() => {
    let last = Date.now();
    const refresh = async () => {
      last = Date.now();
      const ok = await refreshSession();
      if (ok === false) router.replace("/login");
    };
    const timer = setInterval(refresh, REFRESH_EVERY_MS);
    const onVisible = () => {
      if (document.visibilityState === "visible" && Date.now() - last >= REFRESH_EVERY_MS) refresh();
    };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [router]);
  return null;
}
