// Client-safe shelf values shared by forms, cards and server actions.
export const SHELF_STATUSES = ["reading", "want", "read"] as const;
export type ShelfStatus = (typeof SHELF_STATUSES)[number];
export const STATUS_LABELS: Record<ShelfStatus, string> = {
  reading: "Reading",
  want: "Want to read",
  read: "Read",
};

export type NoteKind = "note" | "quote";

export const MAX_NOTE_LENGTH = 5000;
export const MAX_PAGE = 100_000;

export function progressPercent(
  currentPage: number | null,
  totalPages: number | null,
) {
  if (currentPage === null || !totalPages) return null;
  return Math.min(100, Math.round((currentPage / totalPages) * 100));
}
