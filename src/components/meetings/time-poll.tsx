"use client";

import { useActionState, useEffect, useState } from "react";
import {
  followVoteAction,
  proposeTimeAction,
  removeTimeAction,
  timeVoteAction,
} from "@/app/(signed-in)/book-clubs/[clubId]/meetings/[meetingId]/actions";
import { Button } from "@/components/ui/button";
import { DateTimePicker } from "@/components/ui/date-time-picker";
import { FormError } from "@/components/ui/field";
import { cn } from "@/lib/utils";

type Option = {
  id: string;
  startsAt: string;
  proposedBy: string;
  voters: { userId: string; name: string }[];
};

// "Fri 18 Dec · 7:00 pm", in the reader's time zone, after hydration.
function useLocalLabel(iso: string) {
  const [label, setLabel] = useState<string | null>(null);
  useEffect(() => {
    const date = new Date(iso);
    setLabel(
      `${date.toLocaleDateString("en-GB", {
        weekday: "short",
        day: "numeric",
        month: "short",
      })} · ${date
        .toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })
        .toLowerCase()}`,
    );
  }, [iso]);
  return label;
}

function Hidden({ clubId, meetingId }: { clubId: string; meetingId: string }) {
  return (
    <>
      <input type="hidden" name="clubId" value={clubId} />
      <input type="hidden" name="meetingId" value={meetingId} />
    </>
  );
}

function OptionRow({
  clubId,
  meetingId,
  option,
  userId,
  isOwner,
  leading,
}: {
  clubId: string;
  meetingId: string;
  option: Option;
  userId: string;
  isOwner: boolean;
  leading: boolean;
}) {
  const label = useLocalLabel(option.startsAt);
  const [voteState, vote, voting] = useActionState(timeVoteAction, {});
  const [removeState, remove, removing] = useActionState(removeTimeAction, {});
  const mine = option.voters.some((voter) => voter.userId === userId);
  const names = option.voters
    .map((voter) => (voter.userId === userId ? "You" : voter.name))
    .join(", ");

  return (
    <li className="py-2">
      <div className="flex items-center gap-3">
        {/* The whole time is the "I can make it" toggle. */}
        <form action={vote} className="min-w-0 flex-1">
          <Hidden clubId={clubId} meetingId={meetingId} />
          <input type="hidden" name="optionId" value={option.id} />
          <input type="hidden" name="canMake" value={mine ? "no" : "yes"} />
          <button
            type="submit"
            disabled={voting}
            aria-pressed={mine}
            aria-label={`I can make ${label ?? "this time"}`}
            className="flex w-full items-center gap-3 rounded-md py-1 text-left outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60"
          >
            <span
              aria-hidden
              className={cn(
                "grid size-5 shrink-0 place-items-center rounded border text-xs transition-colors",
                mine
                  ? "border-foreground bg-foreground text-background"
                  : "border-border bg-background",
              )}
            >
              {mine && "✓"}
            </span>
            <span className="min-w-0">
              <span className="block whitespace-nowrap font-medium">
                {label ?? "\u00a0"}
                {leading && (
                  <span className="ml-2 font-normal text-muted-foreground">
                    · leading
                  </span>
                )}
              </span>
              {names && (
                <span className="block truncate text-xs text-muted-foreground">
                  {names}
                </span>
              )}
            </span>
          </button>
        </form>
        <span
          className="shrink-0 text-sm text-muted-foreground"
          title={`${option.voters.length} can make it`}
        >
          {option.voters.length}
        </span>
        {(isOwner || option.proposedBy === userId) && (
          <form action={remove}>
            <Hidden clubId={clubId} meetingId={meetingId} />
            <input type="hidden" name="optionId" value={option.id} />
            <button
              type="submit"
              disabled={removing}
              aria-label={`Remove ${label ?? "this time"}`}
              title="Remove time"
              className="grid size-7 place-items-center rounded-full text-muted-foreground transition-colors hover:bg-muted hover:text-foreground disabled:opacity-60"
            >
              ×
            </button>
          </form>
        )}
      </div>
      <FormError>{voteState.error ?? removeState.error}</FormError>
    </li>
  );
}

function ProposeForm({
  clubId,
  meetingId,
}: {
  clubId: string;
  meetingId: string;
}) {
  const [state, action, pending] = useActionState(proposeTimeAction, {});
  const [when, setWhen] = useState<Date | null>(null);
  useEffect(() => {
    if (state.success) setWhen(null);
  }, [state]);
  return (
    <form action={action} className="flex flex-col gap-2">
      <Hidden clubId={clubId} meetingId={meetingId} />
      <input type="hidden" name="startsAt" value={when?.toISOString() ?? ""} />
      <div className="flex gap-2">
        <div className="min-w-0 flex-1">
          <DateTimePicker
            value={when}
            onChange={setWhen}
            placeholder="Suggest a date and time"
          />
        </div>
        <Button type="submit" size="sm" disabled={pending || !when}>
          {pending ? "Adding…" : "Propose"}
        </Button>
      </div>
      <FormError>{state.error}</FormError>
    </form>
  );
}

function FollowVoteButton({
  clubId,
  meetingId,
}: {
  clubId: string;
  meetingId: string;
}) {
  const [state, action, pending] = useActionState(followVoteAction, {});
  return (
    <form action={action}>
      <Hidden clubId={clubId} meetingId={meetingId} />
      <button
        type="submit"
        disabled={pending}
        className="text-sm underline underline-offset-4 hover:text-foreground disabled:opacity-60"
      >
        {pending ? "Switching…" : "Use the leading time instead"}
      </button>
      <FormError>{state.error}</FormError>
    </form>
  );
}

// Members suggest times and mark every one they can make. The leader becomes
// the meeting time unless the owner has set one by hand.
export function TimePoll({
  clubId,
  meetingId,
  options,
  userId,
  isOwner,
  timeLocked,
}: {
  clubId: string;
  meetingId: string;
  options: Option[];
  userId: string;
  isOwner: boolean;
  timeLocked: boolean;
}) {
  // Most votes, earliest on a tie (options arrive earliest first).
  const leader = options.reduce<Option | null>(
    (best, option) =>
      !best || option.voters.length > best.voters.length ? option : best,
    null,
  );

  return (
    <div className="flex flex-col gap-4">
      <p className="text-sm text-muted-foreground">
        {timeLocked
          ? "The owner has set the meeting time, but you can still vote."
          : "Tick every time you can make. The most popular becomes the meeting time."}
      </p>
      {timeLocked && isOwner && leader && (
        <FollowVoteButton clubId={clubId} meetingId={meetingId} />
      )}
      {options.length === 0 ? (
        <p className="text-sm text-muted-foreground">No times suggested yet.</p>
      ) : (
        <ul className="divide-y divide-border">
          {options.map((option) => (
            <OptionRow
              key={option.id}
              clubId={clubId}
              meetingId={meetingId}
              option={option}
              userId={userId}
              isOwner={isOwner}
              leading={option.id === leader?.id && leader.voters.length > 0}
            />
          ))}
        </ul>
      )}
      <ProposeForm clubId={clubId} meetingId={meetingId} />
    </div>
  );
}
