"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { addNoteAction } from "@/app/(signed-in)/shelf/actions";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { MAX_NOTE_LENGTH, type NoteKind } from "@/lib/shelf-constants";
import { cn } from "@/lib/utils";

export function NoteForm({ bookId }: { bookId: string }) {
  const [state, action, pending] = useActionState(addNoteAction, {});
  const [kind, setKind] = useState<NoteKind>("note");
  const [body, setBody] = useState("");
  const [page, setPage] = useState("");
  const saved = useRef(state);

  // Clear the form only after a note is saved; keep it on errors.
  useEffect(() => {
    if (state !== saved.current && state.success) {
      setBody("");
      setPage("");
    }
    saved.current = state;
  }, [state]);

  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="bookId" value={bookId} />
      <fieldset className="flex gap-2">
        <legend className="sr-only">Type</legend>
        {(["note", "quote"] as const).map((option) => (
          <label
            key={option}
            className="cursor-pointer rounded-full border border-border px-3 py-1 text-xs transition-colors hover:bg-muted has-checked:border-transparent has-checked:bg-sage/30 has-focus-visible:ring-2 has-focus-visible:ring-ring"
          >
            <input
              type="radio"
              name="kind"
              value={option}
              checked={kind === option}
              onChange={() => setKind(option)}
              className="sr-only"
            />
            {option === "note" ? "Note" : "Quote"}
          </label>
        ))}
      </fieldset>
      <label htmlFor="note-body" className="sr-only">
        {kind === "quote" ? "Quote" : "Note"}
      </label>
      <Textarea
        id="note-body"
        name="body"
        value={body}
        onChange={(event) => setBody(event.target.value)}
        maxLength={MAX_NOTE_LENGTH}
        required
        placeholder={
          kind === "quote"
            ? "Copy a line worth keeping…"
            : "A thought, a question, something you learned…"
        }
        className={cn("bg-background", kind === "quote" && "font-serif")}
      />
      <div className="flex items-end justify-between gap-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="note-page" className="text-xs text-muted-foreground">
            Page (optional)
          </label>
          <Input
            id="note-page"
            name="page"
            type="number"
            inputMode="numeric"
            min={0}
            value={page}
            onChange={(event) => setPage(event.target.value)}
            className="w-24 bg-background"
          />
        </div>
        <Button type="submit" disabled={pending || !body.trim()}>
          {pending ? "Saving…" : kind === "quote" ? "Save quote" : "Save note"}
        </Button>
      </div>
      <FormError>{state.error}</FormError>
    </form>
  );
}
