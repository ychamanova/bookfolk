"use client";

import { useActionState, useEffect, useRef, useState } from "react";
import { addNoteAction } from "@/app/(signed-in)/shelf/actions";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/field";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { MAX_NOTE_LENGTH, type NoteKind } from "@/lib/shelf-constants";
import { cn } from "@/lib/utils";

export function NoteForm({ bookId, kind }: { bookId: string; kind: NoteKind }) {
  const [state, action, pending] = useActionState(addNoteAction, {});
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
      <input type="hidden" name="kind" value={kind} />
      <label htmlFor={`${kind}-body`} className="sr-only">
        {kind === "quote" ? "Quote" : "Note"}
      </label>
      <Textarea
        id={`${kind}-body`}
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
          <label
            htmlFor={`${kind}-page`}
            className="text-xs text-muted-foreground"
          >
            Page (optional)
          </label>
          <Input
            id={`${kind}-page`}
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
