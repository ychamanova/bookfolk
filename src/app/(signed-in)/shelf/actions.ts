"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireVerifiedActionUser } from "@/lib/auth/session";
import { normalizeBook } from "@/lib/books";
import { logActionFailure, readField as text } from "@/lib/form";
import {
  addShelfBook,
  addShelfNote,
  deleteShelfNote,
  removeShelfBook,
  saveTakeaway,
  updateShelfBook,
} from "@/lib/shelf";
import {
  MAX_NOTE_LENGTH,
  MAX_PAGE,
  type NoteKind,
  SHELF_STATUSES,
  type ShelfStatus,
} from "@/lib/shelf-constants";
import { isUuid } from "@/lib/uuid";

export type ShelfActionState = { error?: string; success?: boolean };

// Blank means "not set"; anything else must be a whole number in range.
function optionalInt(value: string, min: number, max: number) {
  if (!value) return { value: null };
  const number = Number(value);
  if (!Number.isInteger(number) || number < min || number > max) {
    return { error: true as const };
  }
  return { value: number };
}

const logFailure = (what: string, error: unknown) =>
  logActionFailure("shelf", what, error);

function refresh(bookId?: string) {
  revalidatePath("/shelf");
  if (bookId) revalidatePath(`/shelf/${bookId}`);
}

export async function addBookAction(
  _previous: ShelfActionState,
  formData: FormData,
): Promise<ShelfActionState> {
  const user = await requireVerifiedActionUser();
  const book = normalizeBook({
    title: text(formData, "title"),
    author: text(formData, "author"),
    openLibraryKey: text(formData, "openLibraryKey"),
    coverId: text(formData, "coverId"),
  });
  if (!book) return { error: "Search for a book or type its title." };
  if ("error" in book) return book;

  let bookId: string;
  try {
    const result = await addShelfBook(user.id, book);
    bookId = result.id;
  } catch (error) {
    logFailure("add book", error);
    return { error: "The book could not be added. Please try again." };
  }
  refresh();
  redirect(`/shelf/${bookId}`);
}

export async function updateBookAction(
  _previous: ShelfActionState,
  formData: FormData,
): Promise<ShelfActionState> {
  const user = await requireVerifiedActionUser();
  const bookId = text(formData, "bookId");
  if (!isUuid(bookId)) return { error: "Invalid book." };

  const status = text(formData, "status") as ShelfStatus;
  if (!SHELF_STATUSES.includes(status)) return { error: "Pick a status." };
  const currentPage = optionalInt(text(formData, "currentPage"), 0, MAX_PAGE);
  const totalPages = optionalInt(text(formData, "totalPages"), 1, MAX_PAGE);
  if ("error" in currentPage || "error" in totalPages) {
    return { error: "Pages must be whole numbers." };
  }
  if (
    currentPage.value !== null &&
    totalPages.value !== null &&
    currentPage.value > totalPages.value
  ) {
    return { error: "Your page can’t be past the last page." };
  }
  const rating = optionalInt(text(formData, "rating"), 1, 5);
  if ("error" in rating) return { error: "Ratings go from 1 to 5." };

  try {
    const updated = await updateShelfBook(user.id, bookId, {
      status,
      currentPage: currentPage.value,
      totalPages: totalPages.value,
      rating: rating.value,
    });
    if (!updated) return { error: "This book isn’t on your shelf." };
  } catch (error) {
    logFailure("update book", error);
    return { error: "Your changes could not be saved. Please try again." };
  }
  refresh(bookId);
  return { success: true };
}

export async function saveTakeawayAction(
  _previous: ShelfActionState,
  formData: FormData,
): Promise<ShelfActionState> {
  const user = await requireVerifiedActionUser();
  const bookId = text(formData, "bookId");
  if (!isUuid(bookId)) return { error: "Invalid book." };
  const takeaway = text(formData, "takeaway");
  if (takeaway.length > MAX_NOTE_LENGTH) {
    return { error: `Takeaways can be up to ${MAX_NOTE_LENGTH} characters.` };
  }
  try {
    const saved = await saveTakeaway(user.id, bookId, takeaway || null);
    if (!saved) return { error: "This book isn’t on your shelf." };
  } catch (error) {
    logFailure("save takeaway", error);
    return { error: "Your takeaway could not be saved. Please try again." };
  }
  refresh(bookId);
  return { success: true };
}

export async function addNoteAction(
  _previous: ShelfActionState,
  formData: FormData,
): Promise<ShelfActionState> {
  const user = await requireVerifiedActionUser();
  const bookId = text(formData, "bookId");
  if (!isUuid(bookId)) return { error: "Invalid book." };
  const kind: NoteKind = text(formData, "kind") === "quote" ? "quote" : "note";
  const body = text(formData, "body");
  if (!body) {
    return { error: kind === "quote" ? "Type the quote." : "Write a note." };
  }
  if (body.length > MAX_NOTE_LENGTH) {
    return { error: `Notes can be up to ${MAX_NOTE_LENGTH} characters.` };
  }
  const page = optionalInt(text(formData, "page"), 0, MAX_PAGE);
  if ("error" in page) return { error: "Pages must be whole numbers." };

  try {
    const added = await addShelfNote(user.id, bookId, {
      kind,
      body,
      page: page.value,
    });
    if (!added) return { error: "This book isn’t on your shelf." };
  } catch (error) {
    logFailure("add note", error);
    return { error: "Your note could not be saved. Please try again." };
  }
  refresh(bookId);
  return { success: true };
}

export async function deleteNoteAction(
  _previous: ShelfActionState,
  formData: FormData,
): Promise<ShelfActionState> {
  const user = await requireVerifiedActionUser();
  const bookId = text(formData, "bookId");
  const noteId = text(formData, "noteId");
  if (!isUuid(bookId) || !isUuid(noteId)) return { error: "Invalid note." };
  try {
    await deleteShelfNote(user.id, bookId, noteId);
  } catch (error) {
    logFailure("delete note", error);
    return { error: "The note could not be deleted. Please try again." };
  }
  refresh(bookId);
  return {};
}

export async function removeBookAction(
  _previous: ShelfActionState,
  formData: FormData,
): Promise<ShelfActionState> {
  const user = await requireVerifiedActionUser();
  const bookId = text(formData, "bookId");
  if (!isUuid(bookId)) return { error: "Invalid book." };
  try {
    await removeShelfBook(user.id, bookId);
  } catch (error) {
    logFailure("remove book", error);
    return { error: "The book could not be removed. Please try again." };
  }
  refresh();
  redirect("/shelf");
}
