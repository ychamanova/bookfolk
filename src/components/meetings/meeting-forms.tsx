"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import {
  addEntry,
  removeEntry,
  saveMeetingDetails,
  saveRsvp,
} from "@/app/(signed-in)/book-clubs/[clubId]/meetings/[meetingId]/actions";
import { Button } from "@/components/ui/button";
import { DateTimePicker } from "@/components/ui/date-time-picker";
import { FormError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

// "Thursday, 17 December · 7:00 pm", in the reader's time zone. Rendered
// after hydration because the server doesn't know the reader's time zone.
export function MeetingTime({ startsAt }: { startsAt: string | null }) {
  const [label, setLabel] = useState<string | null>(null);
  useEffect(() => {
    if (!startsAt) return setLabel(null);
    const date = new Date(startsAt);
    const day = date.toLocaleDateString("en-GB", {
      weekday: "long",
      day: "numeric",
      month: "long",
    });
    const time = date
      .toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
      .toLowerCase();
    setLabel(`${day} · ${time}`);
  }, [startsAt]);
  if (!startsAt)
    return <span className="text-muted-foreground">No date yet</span>;
  return <span>{label ?? " "}</span>;
}

// Date, time and place as a labelled list, with an Edit button for the
// owner that swaps the list for the form. Dates are formatted after
// hydration, in the reader's time zone.
export function MeetingDetails({
  clubId,
  meetingId,
  startsAt,
  place,
  canEdit,
  fromVote = false,
}: {
  clubId: string;
  meetingId: string;
  startsAt: string | null;
  place: string | null;
  canEdit: boolean;
  /** The time is the leading proposed time, not one the owner set. */
  fromVote?: boolean;
}) {
  const [editing, setEditing] = useState(false);
  const [parts, setParts] = useState<{ day: string; time: string } | null>(
    null,
  );
  useEffect(() => {
    if (!startsAt) return setParts(null);
    const date = new Date(startsAt);
    setParts({
      day: date.toLocaleDateString("en-GB", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      }),
      time: date
        .toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
        .toLowerCase(),
    });
  }, [startsAt]);

  const tbd = <span className="text-muted-foreground">To be decided</span>;
  const rows = [
    { label: "Date", value: startsAt ? (parts?.day ?? "\u00a0") : tbd },
    {
      label: "Time",
      value: startsAt ? (
        <>
          {parts?.time ?? "\u00a0"}
          {fromVote && (
            <span className="text-muted-foreground"> · chosen by vote</span>
          )}
        </>
      ) : (
        tbd
      ),
    },
    { label: "Place", value: place ?? tbd },
  ];

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <h2 className="font-serif text-2xl">Meeting details</h2>
        {canEdit && !editing && (
          <Button
            type="button"
            variant="outline"
            size="xs"
            onClick={() => setEditing(true)}
          >
            {startsAt || place ? "Edit" : "Set date & place"}
          </Button>
        )}
      </div>
      {editing ? (
        <MeetingDetailsForm
          clubId={clubId}
          meetingId={meetingId}
          startsAt={startsAt}
          place={place}
          onDone={() => setEditing(false)}
        />
      ) : (
        <dl className="divide-y divide-border border-y border-border">
          {rows.map((row) => (
            <div
              key={row.label}
              className="grid grid-cols-[5rem_minmax(0,1fr)] items-baseline gap-4 py-2.5"
            >
              <dt className="text-sm text-muted-foreground">{row.label}</dt>
              <dd className="text-sm">{row.value}</dd>
            </div>
          ))}
        </dl>
      )}
    </div>
  );
}

// Owner only: set when and where the club meets.
export function MeetingDetailsForm({
  clubId,
  meetingId,
  startsAt,
  place,
  onDone,
}: {
  clubId: string;
  meetingId: string;
  startsAt: string | null;
  place: string | null;
  onDone?: () => void;
}) {
  const [state, action, pending] = useActionState(saveMeetingDetails, {});
  useEffect(() => {
    if (state.success) onDone?.();
  }, [state.success, onDone]);
  // Set after hydration: the picker works in the reader's local time.
  const [when, setWhen] = useState<Date | null>(null);
  useEffect(() => {
    setWhen(startsAt ? new Date(startsAt) : null);
  }, [startsAt]);

  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="clubId" value={clubId} />
      <input type="hidden" name="meetingId" value={meetingId} />
      {/* The browser's local time, sent as an absolute instant. */}
      <input
        type="hidden"
        name="startsAt"
        value={when ? when.toISOString() : ""}
      />
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5 text-sm">
          <label htmlFor="meeting-starts-at" className="text-muted-foreground">
            Date and time
          </label>
          <DateTimePicker
            id="meeting-starts-at"
            value={when}
            onChange={setWhen}
          />
        </div>
        <div className="flex flex-col gap-1.5 text-sm">
          <label htmlFor="meeting-place" className="text-muted-foreground">
            Place or video link
          </label>
          <Input
            id="meeting-place"
            name="place"
            defaultValue={place ?? ""}
            maxLength={200}
            placeholder="Maya’s living room"
            className="bg-background"
          />
        </div>
      </div>
      <FormError>{state.error}</FormError>
      <div className="flex items-center gap-2">
        <Button type="submit" size="sm" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </Button>
        {onDone && (
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={pending}
            onClick={onDone}
          >
            Cancel
          </Button>
        )}
      </div>
    </form>
  );
}

// Going / Not going for the signed-in member. The chosen one is filled.
export function RsvpChoice({
  clubId,
  meetingId,
  status,
}: {
  clubId: string;
  meetingId: string;
  status: "going" | "not_going" | null;
}) {
  const [state, action, pending] = useActionState(saveRsvp, {});
  const options = [
    { value: "going", label: "I’m going" },
    { value: "not_going", label: "Can’t make it" },
  ] as const;
  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="clubId" value={clubId} />
      <input type="hidden" name="meetingId" value={meetingId} />
      <div className="flex flex-wrap gap-2">
        {options.map((option) => (
          <button
            key={option.value}
            type="submit"
            name="status"
            value={option.value}
            disabled={pending}
            aria-pressed={status === option.value}
            className={cn(
              "inline-flex h-8 items-center gap-1.5 rounded-md border px-3 text-sm font-medium transition-colors outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 disabled:opacity-60",
              status === option.value
                ? "border-foreground bg-foreground text-background"
                : "border-border bg-background text-muted-foreground hover:text-foreground",
            )}
          >
            {status === option.value && <span aria-hidden>✓</span>}
            {option.label}
          </button>
        ))}
      </div>
      <FormError>{state.error}</FormError>
    </form>
  );
}

// Add a discussion question or something you're bringing.
export function EntryForm({
  clubId,
  meetingId,
  kind,
}: {
  clubId: string;
  meetingId: string;
  kind: "question" | "item";
}) {
  const [state, action, pending] = useActionState(addEntry, {});
  const [body, setBody] = useState("");
  const handled = useRef(state);
  useEffect(() => {
    if (state !== handled.current && state.success) setBody("");
    handled.current = state;
  }, [state]);

  const label =
    kind === "question" ? "Add a question" : "Add what you’re bringing";
  return (
    <form action={action} className="flex flex-col gap-2">
      <input type="hidden" name="clubId" value={clubId} />
      <input type="hidden" name="meetingId" value={meetingId} />
      <input type="hidden" name="kind" value={kind} />
      <div className="flex gap-2">
        <Input
          name="body"
          aria-label={label}
          value={body}
          onChange={(event) => setBody(event.target.value)}
          maxLength={500}
          placeholder={
            kind === "question"
              ? "What did you make of the ending?"
              : "Champagne, juice, coffee cake…"
          }
          className="flex-1 bg-background"
        />
        <Button type="submit" size="sm" disabled={pending || !body.trim()}>
          {pending ? "Adding…" : "Add"}
        </Button>
      </div>
      <FormError>{state.error}</FormError>
    </form>
  );
}

export function RemoveEntryButton({
  clubId,
  meetingId,
  entryId,
}: {
  clubId: string;
  meetingId: string;
  entryId: string;
}) {
  const [state, action, pending] = useActionState(removeEntry, {});
  return (
    <form action={action} className="shrink-0">
      <input type="hidden" name="clubId" value={clubId} />
      <input type="hidden" name="meetingId" value={meetingId} />
      <input type="hidden" name="entryId" value={entryId} />
      <button
        type="submit"
        disabled={pending}
        className="text-xs text-muted-foreground underline-offset-4 hover:text-foreground hover:underline disabled:opacity-60"
      >
        {pending ? "Removing…" : "Remove"}
      </button>
      {state.error && (
        <span role="alert" className="ml-2 text-xs text-destructive">
          {state.error}
        </span>
      )}
    </form>
  );
}
