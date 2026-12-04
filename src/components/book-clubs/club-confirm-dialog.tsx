"use client";

import { useActionState } from "react";
import type { ClubActionState } from "@/app/(signed-in)/book-clubs/actions";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/field";
import { DialogClose, ModalDialog } from "@/components/ui/modal-dialog";

type ClubAction = (
  previous: ClubActionState,
  formData: FormData,
) => Promise<ClubActionState>;

function ConfirmForm({
  clubId,
  action,
  confirmLabel,
  pendingLabel,
}: {
  clubId: string;
  action: ClubAction;
  confirmLabel: string;
  pendingLabel: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction} className="mt-5 flex flex-col gap-4">
      <input type="hidden" name="clubId" value={clubId} />
      <FormError>{state.error}</FormError>
      <div className="flex justify-end gap-2">
        <DialogClose render={<Button variant="ghost" disabled={pending} />}>
          Cancel
        </DialogClose>
        <Button type="submit" variant="destructive" disabled={pending}>
          {pending ? pendingLabel : confirmLabel}
        </Button>
      </div>
    </form>
  );
}

export function ClubConfirmDialog({
  clubId,
  title,
  description,
  confirmLabel,
  pendingLabel,
  action,
  open,
  onOpenChange,
}: {
  clubId: string;
  title: string;
  description: string;
  confirmLabel: string;
  pendingLabel: string;
  action: ClubAction;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  return (
    <ModalDialog
      title={title}
      description={description}
      open={open}
      onOpenChange={onOpenChange}
    >
      <ConfirmForm
        clubId={clubId}
        action={action}
        confirmLabel={confirmLabel}
        pendingLabel={pendingLabel}
      />
    </ModalDialog>
  );
}
