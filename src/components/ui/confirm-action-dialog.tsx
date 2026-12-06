"use client";

import { useActionState } from "react";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/field";
import { DialogClose, ModalDialog } from "@/components/ui/modal-dialog";

type ActionState = { error?: string };
type ConfirmAction = (
  previous: ActionState,
  formData: FormData,
) => Promise<ActionState>;

function ConfirmForm({
  fieldName,
  fieldValue,
  action,
  confirmLabel,
  pendingLabel,
  confirmVariant,
}: {
  fieldName: string;
  fieldValue: string;
  action: ConfirmAction;
  confirmLabel: string;
  pendingLabel: string;
  confirmVariant: "default" | "destructive";
}) {
  const [state, formAction, pending] = useActionState(action, {});
  return (
    <form action={formAction} className="mt-5 flex flex-col gap-4">
      <input type="hidden" name={fieldName} value={fieldValue} />
      <FormError>{state.error}</FormError>
      <div className="flex justify-end gap-2">
        <DialogClose render={<Button variant="ghost" disabled={pending} />}>
          Cancel
        </DialogClose>
        <Button type="submit" variant={confirmVariant} disabled={pending}>
          {pending ? pendingLabel : confirmLabel}
        </Button>
      </div>
    </form>
  );
}

export function ConfirmActionDialog({
  fieldName = "clubId",
  fieldValue,
  confirmVariant = "destructive",
  title,
  description,
  confirmLabel,
  pendingLabel,
  action,
  open,
  onOpenChange,
}: {
  /** Hidden form field sent to the action, e.g. clubId or pollId. */
  fieldName?: string;
  fieldValue: string;
  confirmVariant?: "default" | "destructive";
  title: string;
  description: string;
  confirmLabel: string;
  pendingLabel: string;
  action: ConfirmAction;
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
        fieldName={fieldName}
        fieldValue={fieldValue}
        confirmVariant={confirmVariant}
        action={action}
        confirmLabel={confirmLabel}
        pendingLabel={pendingLabel}
      />
    </ModalDialog>
  );
}
