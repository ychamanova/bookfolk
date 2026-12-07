"use client";

import { Delete02Icon } from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import { useState } from "react";
import { deletePollAction } from "@/app/(public)/plan/actions";
import { Button } from "@/components/ui/button";
import { ConfirmActionDialog } from "@/components/ui/confirm-action-dialog";

// Organizer only. "icon" is a small trash button for lists; "text" is a quiet
// button for the poll page.
export function DeletePollButton({
  pollId,
  title,
  variant = "text",
}: {
  pollId: string;
  title: string;
  variant?: "icon" | "text";
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      {variant === "icon" ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={`Delete the poll ${title}`}
          title="Delete poll"
          className="grid size-8 shrink-0 place-items-center rounded-full text-muted-foreground transition-colors outline-none hover:bg-destructive/10 hover:text-destructive focus-visible:ring-2 focus-visible:ring-destructive/40"
        >
          <HugeiconsIcon icon={Delete02Icon} className="size-4" />
        </button>
      ) : (
        <Button
          type="button"
          variant="ghost"
          size="sm"
          className="text-muted-foreground hover:text-destructive"
          onClick={() => setOpen(true)}
        >
          Delete poll
        </Button>
      )}
      <ConfirmActionDialog
        fieldName="pollId"
        fieldValue={pollId}
        title={`Delete “${title}”?`}
        description="This removes the poll, its books, everyone’s scores and suggested times. The link will stop working. This can’t be undone."
        confirmLabel="Delete poll"
        pendingLabel="Deleting…"
        action={deletePollAction}
        open={open}
        onOpenChange={setOpen}
      />
    </>
  );
}
