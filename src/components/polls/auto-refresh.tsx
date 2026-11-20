"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

// Keeps the roster and poll status current while voting is open, without a
// realtime connection. Pauses while the tab is hidden.
export function AutoRefresh({ intervalMs = 10_000 }: { intervalMs?: number }) {
  const router = useRouter();
  useEffect(() => {
    const id = setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, intervalMs);
    return () => clearInterval(id);
  }, [router, intervalMs]);
  return null;
}
