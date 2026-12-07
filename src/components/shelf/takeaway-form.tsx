"use client";

import { useActionState, useState } from "react";
import { saveTakeawayAction } from "@/app/(signed-in)/shelf/actions";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/field";
import { Textarea } from "@/components/ui/textarea";
import { MAX_NOTE_LENGTH } from "@/lib/shelf-constants";

export function TakeawayForm({
  bookId,
  takeaway,
}: {
  bookId: string;
  takeaway: string | null;
}) {
  const [state, action, pending] = useActionState(saveTakeawayAction, {});
  // Controlled so a server error doesn't wipe what was typed.
  const [value, setValue] = useState(takeaway ?? "");
  const dirty = value.trim() !== (takeaway ?? "");

  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="bookId" value={bookId} />
      <label htmlFor="takeaway" className="sr-only">
        Your takeaway
      </label>
      <Textarea
        id="takeaway"
        name="takeaway"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        maxLength={MAX_NOTE_LENGTH}
        placeholder="What stayed with you? What would you tell a friend? One idea to keep."
        className="min-h-28 bg-background font-serif text-base"
      />
      <FormError>{state.error}</FormError>
      <div className="flex items-center gap-3">
        <Button
          type="submit"
          variant="outline"
          size="sm"
          disabled={pending || !dirty}
        >
          {pending ? "Saving…" : "Save takeaway"}
        </Button>
        {state.success && !pending && !dirty && (
          <p role="status" className="text-sm text-muted-foreground">
            Saved.
          </p>
        )}
      </div>
    </form>
  );
}
