"use client";

import { useActionState } from "react";
import { createOrganizerLinkAction } from "@/app/(public)/plan/actions";
import { ShareLink } from "@/components/polls/share-link";
import { Button } from "@/components/ui/button";

export function OrganizerLink({ pollId }: { pollId: string }) {
  const [state, action, pending] = useActionState(
    createOrganizerLinkAction,
    {},
  );
  return (
    <div className="flex flex-col gap-2">
      <h2 className="text-sm font-medium">Manage from another device</h2>
      {state.path ? (
        <ShareLink path={state.path} label="Your private organizer link" />
      ) : (
        <form action={action}>
          <input type="hidden" name="pollId" value={pollId} />
          <Button type="submit" variant="outline" disabled={pending}>
            {pending ? "Creating…" : "Create private organizer link"}
          </Button>
        </form>
      )}
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <p className="text-xs text-muted-foreground">
        Anyone with this link can manage the poll, so keep it to yourself.
        Creating a new link turns off the previous one.
      </p>
    </div>
  );
}
