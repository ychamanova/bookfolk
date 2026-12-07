"use client";

import { useActionState, useState } from "react";
import { createPollAction } from "@/app/(public)/plan/actions";
import {
  type BookDraft,
  BookSearchInput,
} from "@/components/polls/book-search-input";
import { ParticipantNameField } from "@/components/polls/participant-name-field";
import { Button } from "@/components/ui/button";
import { DateTimePicker } from "@/components/ui/date-time-picker";
import { Input } from "@/components/ui/input";
import { LocalTime } from "@/components/ui/local-time";
import {
  DEFAULT_POLL_TITLE,
  MAX_POLL_OPTIONS,
  MAX_POLL_TIMES,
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

export function NewPollForm({
  clubId,
  accountName,
}: {
  clubId?: string;
  /** Signed in: the poll uses the account's name, so none is asked for. */
  accountName?: string;
} = {}) {
  const [state, action, pending] = useActionState(createPollAction, {});
  const [books, setBooks] = useState<BookDraft[]>(() => [
    emptyBook(),
    emptyBook(),
    emptyBook(),
  ]);
  // Controlled, so React's form reset after the action keeps what was typed
  // when the server returns a validation error.
  const [title, setTitle] = useState("");
  const filled = books.filter((book) => book.title.trim());
  // Suggested meeting times, as ISO strings, earliest first.
  const [times, setTimes] = useState<string[]>([]);
  const [draftTime, setDraftTime] = useState<Date | null>(null);
  function addTime() {
    if (!draftTime) return;
    const iso = draftTime.toISOString();
    setTimes((current) =>
      current.includes(iso) ? current : [...current, iso].sort(),
    );
    setDraftTime(null);
  }

  return (
    <form action={action} className="mt-6 flex flex-col gap-5">
      {clubId && <input type="hidden" name="clubId" value={clubId} />}
      {/* A poll for an existing club only needs a title; otherwise the name
          also becomes the new club's name when voting ends. */}
      <div className="flex flex-col gap-1.5">
        <label htmlFor="title" className="text-sm font-medium">
          {clubId ? "Poll title" : "Poll / book club name"}{" "}
          <span className="text-muted-foreground">(optional)</span>
        </label>
        <Input
          id="title"
          name="title"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder={clubId ? DEFAULT_POLL_TITLE : "The Slow Reading Society"}
          maxLength={MAX_POLL_TITLE_LENGTH}
          aria-describedby={clubId ? undefined : "title-hint"}
        />
        {!clubId && (
          <p id="title-hint" className="text-xs text-muted-foreground">
            Your book club takes this name when voting ends. Leave it blank and
            we’ll name it after you.
          </p>
        )}
      </div>
      <ParticipantNameField
        id="name"
        accountName={accountName}
        accountLabel="Organizing as"
      />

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

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1.5 text-sm font-medium">
          Meeting times to vote on{" "}
          <span className="text-muted-foreground">(optional)</span>
        </legend>
        <p className="-mt-1 text-xs text-muted-foreground">
          Everyone ticks the times they can make. The most popular one becomes
          the meeting time for the winning book.
        </p>
        {times.length > 0 && (
          <ul className="flex flex-col divide-y divide-border rounded-md border border-border">
            {times.map((iso) => (
              <li
                key={iso}
                className="flex items-center justify-between gap-3 px-3 py-2 text-sm"
              >
                <LocalTime iso={iso} />
                <input type="hidden" name="time" value={iso} />
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={() =>
                    setTimes((current) => current.filter((t) => t !== iso))
                  }
                >
                  Remove
                </Button>
              </li>
            ))}
          </ul>
        )}
        {times.length < MAX_POLL_TIMES && (
          <div className="flex gap-2">
            <div className="min-w-0 flex-1">
              <DateTimePicker
                value={draftTime}
                onChange={setDraftTime}
                placeholder="Suggest a date and time"
              />
            </div>
            <Button
              type="button"
              variant="outline"
              size="sm"
              disabled={!draftTime}
              onClick={addTime}
            >
              Add time
            </Button>
          </div>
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
