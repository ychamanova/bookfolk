"use client";

import { useActionState, useEffect } from "react";
import { renameClub } from "@/app/(signed-in)/book-clubs/actions";
import { Button } from "@/components/ui/button";
import { Field, FormError } from "@/components/ui/field";
import { DialogClose, ModalDialog } from "@/components/ui/modal-dialog";
import { MAX_CLUB_NAME_LENGTH } from "@/lib/club-constants";

function RenameForm({
  clubId,
  clubName,
  onDone,
}: {
  clubId: string;
  clubName: string;
  onDone: () => void;
}) {
  const [state, action, pending] = useActionState(renameClub, {});
  useEffect(() => {
    if (state.success) onDone();
  }, [state.success, onDone]);

  return (
    <form action={action} className="mt-5 flex flex-col gap-4">
      <input type="hidden" name="clubId" value={clubId} />
      <Field
        label="Book club name"
        id="rename-club-name"
        name="name"
        defaultValue={clubName}
        maxLength={MAX_CLUB_NAME_LENGTH}
        required
        autoFocus
      />
      <FormError>{state.error}</FormError>
      <div className="flex justify-end gap-2">
        <DialogClose render={<Button variant="ghost" disabled={pending} />}>
          Cancel
        </DialogClose>
        <Button type="submit" disabled={pending}>
          {pending ? "Saving…" : "Save name"}
        </Button>
      </div>
    </form>
  );
}

export function RenameClubDialog({
  clubId,
  clubName,
  open,
  onOpenChange,
}: {
  clubId: string;
  clubName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <ModalDialog
      title="Rename book club"
      description="Everyone in the club will see the new name."
      open={open}
      onOpenChange={onOpenChange}
    >
      <RenameForm
        clubId={clubId}
        clubName={clubName}
        onDone={() => onOpenChange(false)}
      />
    </ModalDialog>
  );
}
