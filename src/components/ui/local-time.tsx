"use client";

import { useEffect, useState } from "react";

// "Fri 18 Dec · 7:00 pm"
export function formatShortDateTime(date: Date) {
  return `${date.toLocaleDateString("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
  })} · ${date
    .toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
    .toLowerCase()}`;
}

// Shows a time in the reader's own time zone. Filled in after hydration,
// since the server doesn't know the reader's time zone.
export function LocalTime({ iso }: { iso: string }) {
  const [label, setLabel] = useState<string | null>(null);
  useEffect(() => setLabel(formatShortDateTime(new Date(iso))), [iso]);
  return (
    <time dateTime={iso} suppressHydrationWarning>
      {label ?? " "}
    </time>
  );
}
