"use client";

import { Autocomplete } from "@base-ui/react/autocomplete";
import { useEffect, useRef, useState, useTransition } from "react";
import type { BookSearchResult } from "@/app/api/books/search/route";
import { BookCover } from "@/components/polls/book-cover";
import { MAX_BOOK_TITLE_LENGTH } from "@/lib/polls/constants";
import { cn } from "@/lib/utils";

export type BookDraft = {
  id: string;
  title: string;
  author: string | null;
  openLibraryKey: string | null;
  coverId: number | null;
};

const MIN_QUERY_LENGTH = 3;
const DEBOUNCE_MS = 300;

// Suggestions come from Open Library, but any typed title is accepted: typing
// clears the picked book's metadata and keeps the text as a free-form title.
export function BookSearchInput({
  book,
  label,
  onChange,
}: {
  book: BookDraft;
  label: string;
  onChange: (book: BookDraft) => void;
}) {
  const [results, setResults] = useState<BookSearchResult[]>([]);
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();
  const highlighted = useRef<BookSearchResult | undefined>(undefined);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const controller = useRef<AbortController>(undefined);

  useEffect(
    () => () => {
      clearTimeout(timer.current);
      controller.current?.abort();
    },
    [],
  );

  function search(query: string) {
    clearTimeout(timer.current);
    controller.current?.abort();
    if (query.trim().length < MIN_QUERY_LENGTH) {
      setResults([]);
      setFailed(false);
      return;
    }
    const next = new AbortController();
    controller.current = next;
    timer.current = setTimeout(() => {
      startTransition(async () => {
        try {
          const response = await fetch(
            `/api/books/search?q=${encodeURIComponent(query.trim())}`,
            { signal: next.signal },
          );
          if (!response.ok) throw new Error(String(response.status));
          const body = (await response.json()) as {
            results: BookSearchResult[];
          };
          if (next.signal.aborted) return;
          startTransition(() => {
            setResults(body.results);
            setFailed(false);
          });
        } catch {
          if (next.signal.aborted) return;
          startTransition(() => {
            setResults([]);
            setFailed(true);
          });
        }
      });
    }, DEBOUNCE_MS);
  }

  const query = book.title.trim();
  const status = pending
    ? "Searching…"
    : failed
      ? "Search is unavailable. You can still type the title."
      : query.length >= MIN_QUERY_LENGTH && results.length === 0
        ? "No matches. Your title will be used as typed."
        : null;

  return (
    <Autocomplete.Root
      items={results}
      value={book.title}
      filter={null}
      itemToStringValue={(item: BookSearchResult) => item.title}
      onItemHighlighted={(item) => {
        highlighted.current = item;
      }}
      onValueChange={(value, details) => {
        if (details.reason === "item-press") {
          const picked =
            highlighted.current ?? results.find((item) => item.title === value);
          if (picked) {
            onChange({
              id: book.id,
              title: picked.title.slice(0, MAX_BOOK_TITLE_LENGTH),
              author: picked.author,
              openLibraryKey: picked.key,
              coverId: picked.coverId,
            });
            return;
          }
        }
        onChange({
          id: book.id,
          title: value,
          author: null,
          openLibraryKey: null,
          coverId: null,
        });
        search(value);
      }}
    >
      <Autocomplete.Input
        aria-label={label}
        placeholder="Start typing a title…"
        maxLength={MAX_BOOK_TITLE_LENGTH}
        className="flex h-9 w-full rounded-md border border-border bg-input/30 px-3 py-1 text-sm text-foreground outline-none transition-colors placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50"
      />
      <Autocomplete.Portal hidden={!status && results.length === 0}>
        <Autocomplete.Positioner
          className="z-50 outline-hidden"
          sideOffset={4}
          align="start"
        >
          <Autocomplete.Popup
            aria-busy={pending || undefined}
            className="w-(--anchor-width) max-w-(--available-width) overflow-hidden rounded-lg border border-border bg-popover text-popover-foreground shadow-lg"
          >
            <div className="max-h-[min(var(--available-height),22rem)] overflow-y-auto overscroll-contain py-1">
              <Autocomplete.Status>
                {status && (
                  <div className="px-3 py-2 text-sm text-muted-foreground">
                    {status}
                  </div>
                )}
              </Autocomplete.Status>
              <Autocomplete.List>
                {(item: BookSearchResult) => (
                  <Autocomplete.Item
                    key={item.key}
                    value={item}
                    className={cn(
                      "flex cursor-default items-center gap-3 px-3 py-2 text-sm outline-hidden select-none",
                      "data-highlighted:bg-accent data-highlighted:text-accent-foreground",
                    )}
                  >
                    <BookCover coverId={item.coverId} title={item.title} />
                    <span className="flex min-w-0 flex-col">
                      <span className="truncate font-medium">{item.title}</span>
                      <span className="truncate text-xs text-muted-foreground">
                        {[item.author, item.year].filter(Boolean).join(" · ")}
                      </span>
                    </span>
                  </Autocomplete.Item>
                )}
              </Autocomplete.List>
            </div>
          </Autocomplete.Popup>
        </Autocomplete.Positioner>
      </Autocomplete.Portal>
    </Autocomplete.Root>
  );
}
