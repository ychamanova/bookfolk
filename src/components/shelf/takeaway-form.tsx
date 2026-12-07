"use client";

import { useActionState, useState } from "react";
import { saveTakeawayAction } from "@/app/(signed-in)/shelf/actions";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/field";
import { MAX_NOTE_LENGTH } from "@/lib/shelf-constants";

export function TakeawayForm({
  bookId,
  takeaway,
}: {
  bookId: string;
  takeaway: string | null;
}) {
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
          state.success &&
          !pending && (
            <p role="status" className="text-sm text-muted-foreground">
              Saved.
            </p>
          )
        )}
      </div>
      <FormError>{state.error}</FormError>
      <label htmlFor="takeaway" className="sr-only">
        Your takeaway
      </label>
      {/* Reads as plain text; click anywhere in it to edit. */}
      {/* The tint and padding live on a wrapper so the ruled lines start
          with the text and no stray rule shows in the padding. */}
      <div className="flex flex-1 flex-col rounded-lg bg-muted/50 px-4 py-4 transition-colors hover:bg-muted/70 has-focus-visible:bg-muted/70 has-focus-visible:ring-2 has-focus-visible:ring-ring/40">
        <textarea
          id="takeaway"
          name="takeaway"
          value={value}
          onChange={(event) => setValue(event.target.value)}
          maxLength={MAX_NOTE_LENGTH}
          placeholder="What stayed with you? What would you tell a friend? One idea to keep."
          className="notebook-lines min-h-24 w-full flex-1 resize-none bg-transparent font-hand text-lg leading-8 font-light text-foreground outline-none field-sizing-content placeholder:text-muted-foreground"
        />
      </div>
    </form>
  );
}
