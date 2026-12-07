"use client";

import { useState } from "react";
import { removeBookAction } from "@/app/(signed-in)/shelf/actions";
import { Button } from "@/components/ui/button";
import { ConfirmActionDialog } from "@/components/ui/confirm-action-dialog";

export function RemoveBookButton({
  bookId,
  title,
}: {
  bookId: string;
  title: string;
}) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button
        variant="ghost"
        size="sm"
        className="text-destructive"
        onClick={() => setOpen(true)}
      >
        Remove from shelf
      </Button>
      <ConfirmActionDialog
        fieldName="bookId"
        fieldValue={bookId}
        title={`Remove ${title}?`}
        description="This removes the book from your shelf along with all of its notes, quotes and your takeaway. This can’t be undone."
        confirmLabel="Remove book"
        pendingLabel="Removing…"
        action={removeBookAction}
        open={open}
        onOpenChange={setOpen}
      />
    </>
  );
}
