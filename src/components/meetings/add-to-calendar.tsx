"use client";

import { useEffect, useState } from "react";
import { buttonVariants } from "@/components/ui/button";

// Meetings don't store an end time; assume two hours.
const DURATION_MS = 2 * 60 * 60 * 1000;

// 20261218T190000Z
const utcStamp = (date: Date) =>
  date
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");

// Escapes text for an .ics field (RFC 5545).
const icsText = (value: string) =>
  value.replace(/\\/g, "\\\\").replace(/\n/g, "\\n").replace(/[,;]/g, "\\$&");

export function AddToCalendar({
  meetingId,
  title,
  startsAt,
  place,
  details,
}: {
  meetingId: string;
  /** Event title, e.g. "Book club: Teacher's Pet". */
  title: string;
  startsAt: string;
  place: string | null;
  details: string;
}) {
  const start = new Date(startsAt);
  const end = new Date(start.getTime() + DURATION_MS);
  // Read after hydration so server and browser render the same links.
  const [pageUrl, setPageUrl] = useState("");
  useEffect(() => setPageUrl(window.location.href), []);
  const description = pageUrl ? `${details}\n\n${pageUrl}` : details;

  const google = new URL("https://calendar.google.com/calendar/render");
  google.searchParams.set("action", "TEMPLATE");
  google.searchParams.set("text", title);
  google.searchParams.set("dates", `${utcStamp(start)}/${utcStamp(end)}`);
  google.searchParams.set("details", description);
  if (place) google.searchParams.set("location", place);

  // Apple Calendar, Outlook and most others open a standard .ics file.
  function downloadIcs() {
    const lines = [
      "BEGIN:VCALENDAR",
      "VERSION:2.0",
      "PRODID:-//bookfolk//meetings//EN",
      "CALSCALE:GREGORIAN",
      "BEGIN:VEVENT",
      `UID:${meetingId}@bookfolk`,
      `DTSTAMP:${utcStamp(new Date())}`,
      `DTSTART:${utcStamp(start)}`,
      `DTEND:${utcStamp(end)}`,
      `SUMMARY:${icsText(title)}`,
      `DESCRIPTION:${icsText(description)}`,
      ...(place ? [`LOCATION:${icsText(place)}`] : []),
      ...(pageUrl ? [`URL:${pageUrl}`] : []),
      "END:VEVENT",
      "END:VCALENDAR",
    ];
    const blob = new Blob([lines.join("\r\n")], {
      type: "text/calendar;charset=utf-8",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "book-club-meeting.ics";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className="text-sm text-muted-foreground">Add to calendar:</span>
      <a
        href={google.toString()}
        target="_blank"
        rel="noopener noreferrer"
        className={buttonVariants({ variant: "outline", size: "xs" })}
      >
        Google
      </a>
      <button
        type="button"
        onClick={downloadIcs}
        className={buttonVariants({ variant: "outline", size: "xs" })}
      >
        Apple / Outlook (.ics)
      </button>
    </div>
  );
}
