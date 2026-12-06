"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";

// Keeps the roster and poll status current while voting is open. It polls a
// tiny status endpoint and re-renders the page only when something changed,
// and pauses while the tab is hidden.
export function AutoRefresh({
  pollId,
  version,
  intervalMs = 10_000,
}: {
  pollId: string;
  version: string;
  intervalMs?: number;
}) {
  const router = useRouter();
  useEffect(() => {
    let stopped = false;
    const check = async () => {
      if (document.visibilityState !== "visible") return;
      try {
        const response = await fetch(`/plan/${pollId}/status`, {
          cache: "no-store",
        });
        if (!response.ok) return;
        const body = (await response.json()) as { version: string };
        if (!stopped && body.version !== version) router.refresh();
      } catch {
        // Offline or a transient error: try again next tick.
      }
    };
    const id = setInterval(check, intervalMs);
    document.addEventListener("visibilitychange", check);
    return () => {
      stopped = true;
      clearInterval(id);
      document.removeEventListener("visibilitychange", check);
    };
  }, [router, pollId, version, intervalMs]);
  return null;
}
