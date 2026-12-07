import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BookCover } from "@/components/polls/book-cover";
import { BookDetailsForm } from "@/components/shelf/book-details-form";
import { DeleteNoteButton } from "@/components/shelf/delete-note-button";
import { JournalTabs } from "@/components/shelf/journal-tabs";
import { NoteForm } from "@/components/shelf/note-form";
import { RemoveBookButton } from "@/components/shelf/remove-book-button";
import { TakeawayForm } from "@/components/shelf/takeaway-form";
import { AppPage } from "@/components/ui/app-page";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { requireUser } from "@/lib/auth/session";
import { getShelfBook } from "@/lib/shelf";
import { type NoteKind, progressPercent } from "@/lib/shelf-constants";
import { isUuid } from "@/lib/uuid";

export const metadata: Metadata = { title: "My shelf · bookfolk" };

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });

export default async function ShelfBookPage({
  params,
}: {
  params: Promise<{ bookId: string }>;
}) {
  const user = await requireUser();
  const { bookId } = await params;
  if (!isUuid(bookId)) notFound();
  const book = await getShelfBook(user.id, bookId);
  if (!book) notFound();

  const progress = progressPercent(book.currentPage, book.totalPages);
  const notes = book.notes.filter((note) => note.kind === "note");
  const quotes = book.notes.filter((note) => note.kind === "quote");

  return (
    <AppPage
      eyebrow={book.author ?? undefined}
      title={book.title}
      wide
      framed
      back={
        <Link
          href="/shelf"
          className={buttonVariants({ variant: "ghost", size: "sm" })}
        >
          ← My shelf
        </Link>
      }
      className="grid gap-8 md:grid-cols-[13rem_1fr]"
    >
      <aside className="flex flex-col gap-5">
        <BookCover coverId={book.coverId} title={book.title} size="full" />
        {progress !== null && (
          <div>
            <Progress value={progress} />
            <p className="mt-1.5 text-xs text-muted-foreground">
              Page {book.currentPage} of {book.totalPages} · {progress}%
            </p>
          </div>
        )}
        <dl className="space-y-1 text-xs text-muted-foreground">
          {book.startedAt && (
            <div>
              <dt className="inline">Started </dt>
              <dd className="inline">{formatDate(book.startedAt)}</dd>
            </div>
          )}
          {book.finishedAt && (
            <div>
              <dt className="inline">Finished </dt>
              <dd className="inline">{formatDate(book.finishedAt)}</dd>
            </div>
          )}
          <div>
            <dt className="inline">Added </dt>
            <dd className="inline">{formatDate(book.createdAt)}</dd>
          </div>
        </dl>
        <Card size="compact">
          <BookDetailsForm
            bookId={book.id}
            status={book.status}
            currentPage={book.currentPage}
            totalPages={book.totalPages}
            rating={book.rating}
          />
        </Card>
        <RemoveBookButton bookId={book.id} title={book.title} />
      </aside>

      <div className="min-w-0">
        <JournalTabs
          tabs={[
            {
              value: "takeaway",
              label: "Your takeaway",
              content: (
                <Card size="compact" className="flex flex-1 flex-col">
                  <TakeawayForm
                    bookId={book.id}
                    takeaway={book.takeaway}
                    savedAt={book.takeawaySavedAt}
                  />
                </Card>
              ),
            },
            {
              value: "notes",
              label: notes.length > 0 ? `Notes (${notes.length})` : "Notes",
              content: (
                <NoteList
                  bookId={book.id}
                  kind="note"
                  notes={notes}
                  empty="No notes yet. Jot down a thought, a question, something you learned."
                />
              ),
            },
            {
              value: "quotes",
              label: quotes.length > 0 ? `Quotes (${quotes.length})` : "Quotes",
              content: (
                <NoteList
                  bookId={book.id}
                  kind="quote"
                  notes={quotes}
                  empty="No quotes yet. Copy a line worth keeping."
                />
              ),
            },
          ]}
        />
      </div>
    </AppPage>
  );
}

type ShelfNote =
  Awaited<ReturnType<typeof getShelfBook>> extends infer B
    ? B extends { notes: (infer N)[] }
      ? N
      : never
    : never;

function NoteList({
  bookId,
  kind,
  notes,
  empty,
}: {
  bookId: string;
  kind: NoteKind;
  notes: ShelfNote[];
  empty: string;
}) {
  return (
    <>
      <Card size="compact">
        <NoteForm bookId={bookId} kind={kind} />
      </Card>
      {notes.length === 0 ? (
        <p className="text-sm text-muted-foreground">{empty}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {notes.map((note) => (
            <li key={note.id}>
              <Card size="compact" className="flex gap-3">
                <div className="min-w-0 flex-1">
                  {kind === "quote" ? (
                    <blockquote className="border-l-2 border-sage pl-3 font-serif text-lg leading-relaxed whitespace-pre-wrap">
                      {note.body}
                    </blockquote>
                  ) : (
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">
                      {note.body}
                    </p>
                  )}
                  <p className="mt-2 text-[11px] text-muted-foreground">
                    {note.page !== null && `p. ${note.page} · `}
                    {formatDate(note.createdAt)}
                  </p>
                </div>
                <DeleteNoteButton bookId={bookId} noteId={note.id} />
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
