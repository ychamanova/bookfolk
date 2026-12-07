"use client";

import { Delete02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useActionState } from "react";
import { deleteNoteAction } from "@/app/(signed-in)/shelf/actions";
import { Button } from "@/components/ui/button";

export function DeleteNoteButton({
  bookId,
  noteId,
}: {
  bookId: string;
  noteId: string;
}) {
  const [state, action, pending] = useActionState(deleteNoteAction, {});
  return (
    <form action={action} className="flex items-center gap-2">
      <input type="hidden" name="bookId" value={bookId} />
      <input type="hidden" name="noteId" value={noteId} />
      {state.error && (
        <span role="alert" className="text-xs text-destructive">
          {state.error}
        </span>
      )}
      <Button
        type="submit"
        variant="ghost"
        size="icon-sm"
        disabled={pending}
        aria-label="Delete note"
        className="text-muted-foreground"
      >
        <HugeiconsIcon icon={Delete02Icon} />
      </Button>
    </form>
  );
}
