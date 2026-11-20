"use client";

import { useActionState } from "react";
import { joinClubAction } from "@/app/(public)/plan/actions";
import { Button } from "@/components/ui/button";

export function JoinClubForm({
  pollId,
  label,
}: {
  pollId: string;
  label: string;
}) {
  const [state, action, pending] = useActionState(joinClubAction, {});
  return (
    <form action={action} className="mt-6 flex flex-col gap-3">
      <input type="hidden" name="pollId" value={pollId} />
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <Button type="submit" size="lg" disabled={pending} className="w-full">
        {pending ? "Joining…" : label}
      </Button>
    </form>
  );
}
