import "server-only";

import { and, asc, desc, eq, sql } from "drizzle-orm";
import type { BookInput } from "@/lib/books";
import { db } from "@/lib/db";
import { shelfBooks, shelfNotes } from "@/lib/db/schema";
import type { NoteKind, ShelfStatus } from "@/lib/shelf-constants";

// Every query is scoped to the owner, so one reader can never see or change
// another's shelf even with a guessed id.
const ownBook = (userId: string, bookId: string) =>
  and(eq(shelfBooks.id, bookId), eq(shelfBooks.userId, userId));

export async function getShelf(userId: string) {
  return db
    .select({
      id: shelfBooks.id,
      title: shelfBooks.title,
      author: shelfBooks.author,
      coverId: shelfBooks.coverId,
      status: shelfBooks.status,
      currentPage: shelfBooks.currentPage,
      totalPages: shelfBooks.totalPages,
      rating: shelfBooks.rating,
      noteCount: sql<number>`(
        SELECT count(*)::int FROM ${shelfNotes}
        WHERE ${shelfNotes.shelfBookId} = ${shelfBooks.id}
      )`,
    })
    .from(shelfBooks)
    .where(eq(shelfBooks.userId, userId))
    .orderBy(desc(shelfBooks.updatedAt));
}

export type ShelfBookSummary = Awaited<ReturnType<typeof getShelf>>[number];

// Returns the existing book's id if this Open Library book is already shelved.
export async function addShelfBook(userId: string, book: BookInput) {
  const [inserted] = await db
    .insert(shelfBooks)
    .values({ ...book, userId })
    .onConflictDoNothing({
      target: [shelfBooks.userId, shelfBooks.openLibraryKey],
      where: sql`${shelfBooks.openLibraryKey} IS NOT NULL`,
    })
    .returning({ id: shelfBooks.id });
  if (inserted) return { id: inserted.id, existed: false };
  const [existing] = await db
    .select({ id: shelfBooks.id })
    .from(shelfBooks)
    .where(
      and(
        eq(shelfBooks.userId, userId),
        eq(shelfBooks.openLibraryKey, book.openLibraryKey ?? ""),
      ),
    );
  if (!existing) throw new Error("Shelf insert returned no row");
  return { id: existing.id, existed: true };
}

export async function getShelfBook(userId: string, bookId: string) {
  // Notes are only returned if the owner-scoped book row exists, so the two
  // queries can run together without leaking anyone else's notes.
  const [[book], notes] = await Promise.all([
    db.select().from(shelfBooks).where(ownBook(userId, bookId)),
    db
      .select({
        id: shelfNotes.id,
        kind: shelfNotes.kind,
        body: shelfNotes.body,
        page: shelfNotes.page,
        createdAt: shelfNotes.createdAt,
      })
      .from(shelfNotes)
      .where(eq(shelfNotes.shelfBookId, bookId))
      .orderBy(asc(shelfNotes.page), desc(shelfNotes.createdAt)),
  ]);
  return book ? { ...book, notes } : null;
}

export type ShelfBookDetail = NonNullable<
  Awaited<ReturnType<typeof getShelfBook>>
>;

// Moving to "reading" or "read" stamps the start and finish dates the first
// time, so the reader's history fills itself in.
export async function updateShelfBook(
  userId: string,
  bookId: string,
  changes: {
    status: ShelfStatus;
    currentPage: number | null;
    totalPages: number | null;
    rating: number | null;
  },
) {
  const now = new Date().toISOString();
  const updated = await db
    .update(shelfBooks)
    .set({
      ...changes,
      updatedAt: now,
      startedAt:
        changes.status === "want"
          ? shelfBooks.startedAt
          : sql`coalesce(${shelfBooks.startedAt}, ${now})`,
      finishedAt:
        changes.status === "read"
          ? sql`coalesce(${shelfBooks.finishedAt}, ${now})`
          : null,
    })
    .where(ownBook(userId, bookId))
    .returning({ id: shelfBooks.id });
  return updated.length > 0;
}

export async function saveTakeaway(
  userId: string,
  bookId: string,
  takeaway: string | null,
) {
  const updated = await db
    .update(shelfBooks)
    .set({
      takeaway,
      takeawaySavedAt: takeaway ? sql`now()` : null,
      updatedAt: new Date().toISOString(),
    })
    .where(ownBook(userId, bookId))
    .returning({ id: shelfBooks.id });
  return updated.length > 0;
}

export async function removeShelfBook(userId: string, bookId: string) {
  const removed = await db
    .delete(shelfBooks)
    .where(ownBook(userId, bookId))
    .returning({ id: shelfBooks.id });
  return removed.length > 0;
}

export async function addShelfNote(
  userId: string,
  bookId: string,
  note: { kind: NoteKind; body: string; page: number | null },
) {
  return db.transaction(async (tx) => {
    const [book] = await tx
      .update(shelfBooks)
      .set({ updatedAt: new Date().toISOString() })
      .where(ownBook(userId, bookId))
      .returning({ id: shelfBooks.id });
    if (!book) return false;
    await tx.insert(shelfNotes).values({ ...note, shelfBookId: book.id });
    return true;
  });
}

export async function deleteShelfNote(
  userId: string,
  bookId: string,
  noteId: string,
) {
  const deleted = await db
    .delete(shelfNotes)
    .where(
      and(
        eq(shelfNotes.id, noteId),
        eq(shelfNotes.shelfBookId, bookId),
        sql`EXISTS (SELECT 1 FROM ${shelfBooks} WHERE ${ownBook(userId, bookId)})`,
      ),
    )
    .returning({ id: shelfNotes.id });
  return deleted.length > 0;
}
