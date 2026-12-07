"use client";

import { useActionState } from "react";
import { inviteMember } from "@/app/(signed-in)/book-clubs/actions";
import { Button } from "@/components/ui/button";
import { Field, FormError } from "@/components/ui/field";
import { DialogClose, ModalDialog } from "@/components/ui/modal-dialog";
import { MAX_EMAIL_LENGTH } from "@/lib/email";

function InviteForm({ clubId }: { clubId: string }) {
  const [state, action, pending] = useActionState(inviteMember, {});

  if (state.success) {
    return (
      <div className="mt-5 space-y-5">
        <p role="status" className="text-sm text-muted-foreground">
          Invitation saved. No email is sent, so let them know. They can accept
          it under Invited in the sidebar once they sign in and verify this
          exact address.
        </p>
        <DialogClose render={<Button />}>Done</DialogClose>
      </div>
    );
  }

  return (
    <form action={action} className="mt-5 flex flex-col gap-4">
      <input type="hidden" name="clubId" value={clubId} />
      <Field
        label="Email address"
        id="invite-email"
        name="email"
        type="email"
        autoComplete="email"
        maxLength={MAX_EMAIL_LENGTH}
        required
      />
      <FormError>{state.error}</FormError>
      <div className="flex justify-end gap-2">
        <DialogClose render={<Button variant="ghost" disabled={pending} />}>
          Cancel
        </DialogClose>
        <Button type="submit" disabled={pending}>
          {pending ? "Inviting…" : "Invite member"}
        </Button>
      </div>
    </form>
  );
}

export function InviteMemberDialog({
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
      title="Invite a member"
      description={`Invite someone to ${clubName} using their email address.`}
      open={open}
      onOpenChange={onOpenChange}
    >
      <InviteForm clubId={clubId} />
    </ModalDialog>
  );
}
