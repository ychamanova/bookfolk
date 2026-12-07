"use client";

import { useState } from "react";
import { Input } from "@/components/ui/input";
import { MAX_DISPLAY_NAME_LENGTH } from "@/lib/polls/constants";

// Signed-in people take part under their account name, so the field becomes
// a short "Voting as …" line. Everyone else types a name.
export function ParticipantNameField({
  accountName,
  accountLabel,
  id,
  defaultValue = "",
}: {
  accountName?: string;
  /** e.g. "Voting as" or "Organizing as" */
  accountLabel: string;
  id: string;
  defaultValue?: string;
}) {
  // Controlled so a server error doesn't wipe the typed name on form reset.
  const [name, setName] = useState(defaultValue);

  if (accountName) {
    return (
      <p className="text-sm text-muted-foreground">
        {accountLabel}{" "}
        <span className="font-medium text-foreground">{accountName}</span>
      </p>
    );
  }
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium">
        Your name
      </label>
      <Input
        id={id}
        name="name"
        required
        value={name}
        onChange={(event) => setName(event.target.value)}
        autoComplete="given-name"
        maxLength={MAX_DISPLAY_NAME_LENGTH}
      />
    </div>
  );
}
