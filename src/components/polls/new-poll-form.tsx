"use client";

import { useActionState, useState } from "react";
import { createPollAction } from "@/app/(public)/plan/actions";
import {
  type BookDraft,
  BookSearchInput,
} from "@/components/polls/book-search-input";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DEFAULT_POLL_TITLE,
  MAX_DISPLAY_NAME_LENGTH,
  MAX_POLL_OPTIONS,
  MAX_POLL_TITLE_LENGTH,
  MIN_POLL_OPTIONS,
} from "@/lib/polls/constants";

const emptyBook = (): BookDraft => ({
  id: crypto.randomUUID(),
  title: "",
  author: null,
  openLibraryKey: null,
  coverId: null,
});

export function NewPollForm() {
  const [state, action, pending] = useActionState(createPollAction, {});
  const [books, setBooks] = useState<BookDraft[]>(() => [
    emptyBook(),
    emptyBook(),
    emptyBook(),
  ]);
  // Controlled, so React's form reset after the action keeps what was typed
  // when the server returns a validation error.
  const [title, setTitle] = useState("");
  const [name, setName] = useState("");
  const filled = books.filter((book) => book.title.trim());

  return (
    <form action={action} className="mt-6 flex flex-col gap-5">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="title" className="text-sm font-medium">
          Poll title <span className="text-muted-foreground">(optional)</span>
        </label>
        <Input
          id="title"
          name="title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder={DEFAULT_POLL_TITLE}
          maxLength={MAX_POLL_TITLE_LENGTH}
        />
      </div>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="name" className="text-sm font-medium">
          Your name
        </label>
        <Input
          id="name"
          name="name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          required
          autoComplete="given-name"
          maxLength={MAX_DISPLAY_NAME_LENGTH}
        />
      </div>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 text-sm font-medium">
          Books to vote on{" "}
          <span className="text-muted-foreground">
            ({MIN_POLL_OPTIONS}–{MAX_POLL_OPTIONS})
          </span>
        </legend>
        {books.map((book, index) => (
          <div key={book.id} className="flex items-center gap-2">
            <div className="min-w-0 flex-1">
              <BookSearchInput
                book={book}
                label={`Book ${index + 1}`}
                onChange={(next) =>
                  setBooks((current) =>
                    current.map((item) => (item.id === next.id ? next : item)),
                  )
                }
              />
              {book.author && (
                <p className="mt-1 truncate pl-3 text-xs text-muted-foreground">
                  by {book.author}
                </p>
              )}
            </div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              aria-label={`Remove book ${index + 1}`}
              disabled={books.length <= MIN_POLL_OPTIONS}
              onClick={() =>
                setBooks((current) =>
                  current.filter((item) => item.id !== book.id),
                )
              }
            >
              Remove
            </Button>
          </div>
        ))}
        {books.length < MAX_POLL_OPTIONS && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            className="self-start"
            onClick={() => setBooks((current) => [...current, emptyBook()])}
          >
            Add another book
          </Button>
        )}
      </fieldset>

      <input
        type="hidden"
        name="books"
        value={JSON.stringify(
          filled.map(({ title, author, openLibraryKey, coverId }) => ({
            title,
            author,
            openLibraryKey,
            coverId,
          })),
        )}
      />
      {state.error && (
        <p role="alert" className="text-sm text-destructive">
          {state.error}
        </p>
      )}
      <Button
        type="submit"
        size="lg"
        disabled={pending || filled.length < MIN_POLL_OPTIONS}
        className="mt-1 w-full"
      >
        {pending ? "Creating…" : "Create poll & get link"}
      </Button>
    </form>
  );
}
