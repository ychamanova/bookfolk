"use client";

import { useActionState, useState } from "react";
import { submitBallotAction } from "@/app/(public)/plan/actions";
import { BookCover } from "@/components/polls/book-cover";
import { ParticipantNameField } from "@/components/polls/participant-name-field";
import { Button } from "@/components/ui/button";
import { LocalTime } from "@/components/ui/local-time";
import { MAX_SCORE } from "@/lib/polls/tally";
import { cn } from "@/lib/utils";

type Option = {
  id: string;
  title: string;
  author: string | null;
  coverId: number | null;
};

const SCORE_LABELS = ["Skip", "Meh", "Maybe", "Sure", "Keen", "Must read"];

export function BallotForm({
  pollId,
  options,
  defaultName,
  defaultScores,
  hasVoted,
  accountName,
  times = [],
  defaultTimes = [],
}: {
  /** Suggested meeting times to tick. */
  times?: { id: string; startsAt: string }[];
  /** Times this voter already ticked. */
  defaultTimes?: string[];
  /** Signed in: votes under the account's name, so none is asked for. */
  accountName?: string;
  pollId: string;
  options: Option[];
  defaultName: string;
  defaultScores: Record<string, number>;
  hasVoted: boolean;
}) {
  const [state, action, pending] = useActionState(submitBallotAction, {});
  const [scores, setScores] = useState(defaultScores);
  const anyScored = Object.values(scores).some((score) => score > 0);

  return (
    <form action={action} className="flex flex-col gap-5">
      <input type="hidden" name="pollId" value={pollId} />
      <ParticipantNameField
        id="voter-name"
        accountName={accountName}
        accountLabel="Voting as"
        defaultValue={defaultName}
      />

      <ul className="flex flex-col gap-3">
        {options.map((option) => {
          const current = scores[option.id] ?? 0;
          return (
            <li key={option.id}>
              <fieldset className="rounded-xl border border-border bg-background/60 p-3">
                <legend className="sr-only">Score for {option.title}</legend>
                <div className="flex items-center gap-3">
                  <BookCover
                    coverId={option.coverId}
                    title={option.title}
                    size="md"
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium leading-snug">{option.title}</p>
                    {option.author && (
                      <p className="text-sm text-muted-foreground">
                        {option.author}
                      </p>
                    )}
                    <div className="mt-2 flex flex-wrap items-center gap-1">
                      {Array.from({ length: MAX_SCORE + 1 }, (_, score) => (
                        <label
                          // biome-ignore lint/suspicious/noArrayIndexKey: scores are fixed positions
                          key={score}
                          title={SCORE_LABELS[score]}
                          className={cn(
                            "relative flex h-8 min-w-8 cursor-pointer items-center justify-center rounded-full border px-2 text-sm transition-colors",
                            "has-focus-visible:ring-[3px] has-focus-visible:ring-ring/50",
                            score === 0
                              ? "border-transparent text-muted-foreground hover:text-foreground"
                              : score <= current
                                ? "border-primary bg-primary text-primary-foreground"
                                : "border-border bg-input/30 text-muted-foreground hover:border-ring",
                          )}
                        >
                          <input
                            type="radio"
                            name={`score:${option.id}`}
                            value={score}
                            checked={current === score}
                            onChange={() =>
                              setScores((all) => ({
                                ...all,
                                [option.id]: score,
                              }))
                            }
                            className="sr-only"
                          />
                          {score === 0 ? (
                            "Skip"
                          ) : (
                            <>
                              <span aria-hidden>★</span>
                              <span className="sr-only">
                                {score} of {MAX_SCORE}, {SCORE_LABELS[score]}
                              </span>
                            </>
                          )}
                        </label>
                      ))}
                      <span
                        aria-hidden
                        className="ml-1 text-xs text-muted-foreground"
                      >
                        {current > 0 ? SCORE_LABELS[current] : ""}
                      </span>
                    </div>
                  </div>
                </div>
              </fieldset>
            </li>
          );
        })}
      </ul>

      {times.length > 0 && (
        <fieldset className="flex flex-col gap-2 rounded-xl border border-border bg-background/60 p-3">
          <legend className="px-1 text-sm font-medium">
            When can you meet?{" "}
            <span className="font-normal text-muted-foreground">
              Tick every time that works.
            </span>
          </legend>
          {times.map((time) => (
            <label
              key={time.id}
              className="flex cursor-pointer items-center gap-3 rounded-md px-1 py-1.5 text-sm hover:bg-muted/50"
            >
              <input
                type="checkbox"
                name="time"
                value={time.id}
                defaultChecked={defaultTimes.includes(time.id)}
                className="size-4 accent-foreground"
              />
              <LocalTime iso={time.startsAt} />
            </label>
          ))}
        </fieldset>
      )}

      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      {state.success && !pending && (
        <p role="status" className="text-sm text-muted-foreground">
          Your scores are saved. You can change them until voting closes.
        </p>
      )}
      <Button
        type="submit"
        size="lg"
        disabled={pending || !anyScored}
        className="w-full"
      >
        {pending ? "Saving…" : hasVoted ? "Update my scores" : "Submit my vote"}
      </Button>
    </form>
  );
}
