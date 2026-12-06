"use client";

import { useState } from "react";
import { closePollAction } from "@/app/(public)/plan/actions";
import { Button } from "@/components/ui/button";
import { ConfirmActionDialog } from "@/components/ui/confirm-action-dialog";

export function ClosePollButton({
  pollId,
  votedCount,
  waitingCount,
}: {
  pollId: string;
  votedCount: number;
  waitingCount: number;
}) {
  const [open, setOpen] = useState(false);
  const people = (n: number) =>
    `${n} ${n === 1 ? "person has" : "people have"}`;
  return (
    <>
      <Button
        type="button"
        size="lg"
        className="w-full"
        disabled={votedCount === 0}
        onClick={() => setOpen(true)}
      >
        Close voting & pick the book
      </Button>
      <ConfirmActionDialog
        fieldName="pollId"
        fieldValue={pollId}
        confirmVariant="default"
        title="Close voting?"
        description={`${people(votedCount)} voted${
          waitingCount > 0
            ? ` and ${waitingCount} joined without voting yet`
            : ""
        }. Once closed, nobody can change their scores and the winning book is revealed.`}
        confirmLabel="Close & reveal winner"
        pendingLabel="Closing…"
        action={closePollAction}
        open={open}
        onOpenChange={setOpen}
      />
    </>
  );
}
