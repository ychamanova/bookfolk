"use client";

import { useActionState } from "react";
import { updateBookAction } from "@/app/(signed-in)/shelf/actions";
import { StarRatingInput } from "@/components/shelf/star-rating";
import { Button } from "@/components/ui/button";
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

  return (
    <form action={action} className="flex flex-col gap-5">
      <input type="hidden" name="bookId" value={bookId} />
      <fieldset>
        <legend className="text-sm font-medium">Status</legend>
        <div className="mt-2 flex flex-wrap gap-2">
          {STATUS_ORDER.map((value) => (
            <label
              key={value}
              className={cn(
                "cursor-pointer rounded-full border border-border px-3 py-1.5 text-sm transition-colors hover:bg-muted",
                "has-checked:border-ink/80 has-checked:bg-primary has-focus-visible:ring-2 has-focus-visible:ring-ring",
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

      <StarRatingInput name="rating" defaultValue={rating} />

      <FormError>{state.error}</FormError>
      <div className="flex items-center gap-3">
        <Button type="submit" variant="outline" disabled={pending}>
          {pending ? "Saving…" : "Save"}
        </Button>
        {state.success && !pending && (
          <p role="status" className="text-sm text-muted-foreground">
            Saved.
          </p>
        )}
      </div>
    </form>
  );
}
