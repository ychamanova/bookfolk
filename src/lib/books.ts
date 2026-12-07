import { collapseWhitespace } from "@/lib/form";
import {
  MAX_AUTHOR_LENGTH,
  MAX_BOOK_TITLE_LENGTH,
  OPEN_LIBRARY_KEY_PATTERN,
} from "@/lib/polls/constants";

export type BookInput = {
  title: string;
  author: string | null;
  openLibraryKey: string | null;
  coverId: number | null;
};

const MAX_COVER_ID = 2_147_483_647;

// Cleans a book sent from the browser (polls and the shelf both accept a
// picked Open Library result or a free-typed title). Metadata that doesn't
// look right is dropped rather than rejected.
export function normalizeBook(input: {
  title?: unknown;
  author?: unknown;
  openLibraryKey?: unknown;
  coverId?: unknown;
}): BookInput | { error: string } | null {
  const title = collapseWhitespace(
    typeof input.title === "string" ? input.title : "",
  );
  if (!title) return null;
  if (title.length > MAX_BOOK_TITLE_LENGTH) {
    return {
      error: `Book titles can be up to ${MAX_BOOK_TITLE_LENGTH} characters.`,
    };
  }
  const author =
    typeof input.author === "string"
      ? collapseWhitespace(input.author).slice(0, MAX_AUTHOR_LENGTH) || null
      : null;
  const openLibraryKey =
    typeof input.openLibraryKey === "string" &&
    OPEN_LIBRARY_KEY_PATTERN.test(input.openLibraryKey)
      ? input.openLibraryKey
      : null;
  // JSON sends a number; a form field sends digits.
  const cover =
    typeof input.coverId === "number"
      ? input.coverId
      : typeof input.coverId === "string" && /^\d+$/.test(input.coverId)
        ? Number(input.coverId)
        : Number.NaN;
  const coverId =
    Number.isSafeInteger(cover) && cover > 0 && cover <= MAX_COVER_ID
      ? cover
      : null;
  return { title, author, openLibraryKey, coverId };
}
