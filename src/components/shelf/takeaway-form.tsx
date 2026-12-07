"use client";

import { useActionState, useEffect, useState } from "react";
import { saveTakeawayAction } from "@/app/(signed-in)/shelf/actions";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/field";
import { MAX_NOTE_LENGTH } from "@/lib/shelf-constants";

const MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "May",
  "Jun",
  "Jul",
  "Aug",
  "Sep",
  "Oct",
  "Nov",
  "Dec",
];

// "17 Dec, '26", in the reader's own time zone.
function stampDate(date: Date) {
  const year = String(date.getFullYear()).slice(-2);
  return `${date.getDate()} ${MONTHS[date.getMonth()]}, '${year}`;
}

// Dates depend on the browser's time zone, so they're filled in after
// hydration rather than on the server.
function useStamp(value: string | null) {
  const [stamp, setStamp] = useState<string | null>(null);
  useEffect(() => {
    setStamp(stampDate(value ? new Date(value) : new Date()));
  }, [value]);
  return stamp;
}

export function TakeawayForm({
  bookId,
  takeaway,
  savedAt,
}: {
  bookId: string;
  takeaway: string | null;
  /** When the takeaway was last saved. */
  savedAt: string | null;
}) {
  const today = useStamp(null);
  const savedStamp = useStamp(savedAt);
  const saved = takeaway ?? "";
  // Controlled so a server error doesn't wipe what was typed.
  const [value, setValue] = useState(saved);
  const [state, action, pending] = useActionState(saveTakeawayAction, {});
  const dirty = value.trim() !== saved;

  return (
    <form action={action} className="flex flex-1 flex-col gap-3">
      <input type="hidden" name="bookId" value={bookId} />
      {/* Actions sit above the text so they stay in view while it grows. */}
      <div className="flex min-h-8 items-center justify-end gap-2">
        {dirty ? (
          <>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={pending}
              onClick={() => setValue(saved)}
            >
              Cancel
            </Button>
            <Button type="submit" size="sm" disabled={pending}>
              {pending ? "Saving…" : "Save"}
            </Button>
          </>
        ) : (
          // Today's date while you're not editing.
          <p className="font-hand text-base text-muted-foreground">{today}</p>
        )}
      </div>
      <FormError>{state.error}</FormError>
      {/* The tint and padding live on the outer box; the ruled lines live on
          the inner one so they start with the text and fill the panel. The
          inner box is a label, so clicking anywhere in it puts the cursor in
          the text. */}
      <div className="flex flex-1 flex-col rounded-lg bg-muted/50 px-4 py-4 transition-colors hover:bg-muted/70 has-focus-visible:bg-muted/70 has-focus-visible:ring-2 has-focus-visible:ring-ring/40">
        <label
          htmlFor="takeaway"
          className="notebook-lines flex flex-1 cursor-text flex-col font-hand text-lg leading-8 font-light"
        >
          <textarea
            id="takeaway"
            name="takeaway"
            aria-label="Your takeaway"
            value={value}
            onChange={(event) => setValue(event.target.value)}
            maxLength={MAX_NOTE_LENGTH}
            placeholder="What stayed with you? What would you tell a friend? One idea to keep."
            className="min-h-8 w-full resize-none bg-transparent text-foreground outline-none field-sizing-content placeholder:text-muted-foreground"
          />
          {/* Date stamp from the last save, one line below the text. */}
          {saved && savedStamp && (
            <span className="text-sm text-muted-foreground">
              — {savedStamp}
            </span>
          )}
        </label>
      </div>
    </form>
  );
}
