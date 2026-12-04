"use client";

import { useActionState } from "react";
import { createClub } from "@/app/(signed-in)/book-clubs/actions";
import { Button } from "@/components/ui/button";
import { Field, FormError } from "@/components/ui/field";
import { MAX_CLUB_NAME_LENGTH } from "@/lib/club-constants";

export function NewClubForm() {
  const [state, action, pending] = useActionState(createClub, {});
  return (
    <form action={action} className="mt-6 flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <Field
          label="Book club name"
          name="name"
          type="text"
          required
          maxLength={MAX_CLUB_NAME_LENGTH}
          autoFocus
          aria-describedby={state.error ? "name-error" : undefined}
        />
        <FormError id="name-error">{state.error}</FormError>
      </div>
      <Button type="submit" disabled={pending} className="mt-2 w-full">
        {pending ? "Creating…" : "Create book club"}
      </Button>
    </form>
  );
}
