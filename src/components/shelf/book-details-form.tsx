"use client";

import {
  type FormEvent,
  startTransition,
  useActionState,
  useEffect,
  useRef,
} from "react";
import { updateBookAction } from "@/app/(signed-in)/shelf/actions";
import { StarRatingInput } from "@/components/shelf/star-rating";
import { Field, FormError } from "@/components/ui/field";
import { type ShelfStatus, STATUS_LABELS } from "@/lib/shelf-constants";
import { cn } from "@/lib/utils";

// Shown in reading order, not the shelf's grouping order.
const STATUS_ORDER: ShelfStatus[] = ["want", "reading", "read"];

export function BookDetailsForm({
  bookId,
  status,
  currentPage,
  totalPages,
  rating,
}: {
  bookId: string;
  status: ShelfStatus;
  currentPage: number | null;
  totalPages: number | null;
  rating: number | null;
}) {
  const [state, action, pending] = useActionState(updateBookAction, {});
  const formRef = useRef<HTMLFormElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  // Every change saves itself: picks save right away, typed page numbers
  // wait for a pause so we don't save on each keystroke.
  const scheduleSave = (delay = 0) => {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => formRef.current?.requestSubmit(), delay);
  };
  useEffect(() => () => clearTimeout(timer.current), []);

  // Submit by hand rather than via `action` so React doesn't reset the
  // fields after each save while someone is still typing.
  const onSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    startTransition(() => action(data));
  };

  return (
    <form
      ref={formRef}
      onSubmit={onSubmit}
      onChange={(event) => {
        const target = event.target as unknown as HTMLInputElement;
        scheduleSave(target.type === "number" ? 700 : 0);
      }}
      onBlur={(event) => {
        if ((event.target as unknown as HTMLInputElement).type === "number")
          scheduleSave();
      }}
      className="relative flex flex-col gap-5"
    >
      <input type="hidden" name="bookId" value={bookId} />
      <fieldset>
        <legend className="text-sm font-medium">Status</legend>
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-2">
          {STATUS_ORDER.map((value) => (
            <label
              key={value}
              className={cn(
                "cursor-pointer border-b border-transparent pb-0.5 text-sm text-muted-foreground transition-colors hover:text-foreground",
                "has-checked:border-foreground has-checked:text-foreground has-focus-visible:underline",
              )}
            >
              <input
                type="radio"
                name="status"
                value={value}
                defaultChecked={status === value}
                className="sr-only"
              />
              {STATUS_LABELS[value]}
            </label>
          ))}
        </div>
      </fieldset>

      <div className="grid grid-cols-2 gap-3">
        <Field
          label="I’m on page"
          name="currentPage"
          type="number"
          inputMode="numeric"
          min={0}
          defaultValue={currentPage ?? ""}
        />
        <Field
          label="Total pages"
          name="totalPages"
          type="number"
          inputMode="numeric"
          min={1}
          defaultValue={totalPages ?? ""}
        />
      </div>

      <StarRatingInput
        name="rating"
        defaultValue={rating}
        onValueChange={() => scheduleSave()}
      />

      <FormError>{state.error}</FormError>
      {/* Overlaid beside the "Status" heading so it takes no extra space. */}
      <p
        role="status"
        className="absolute top-0 right-0 text-xs leading-5 text-muted-foreground"
      >
        {pending ? "Saving…" : state.success ? "Saved." : ""}
      </p>
    </form>
  );
}
