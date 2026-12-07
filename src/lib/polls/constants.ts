export const MAX_POLL_TITLE_LENGTH = 80;
export const MAX_BOOK_TITLE_LENGTH = 200;
export const MAX_AUTHOR_LENGTH = 200;
export const MAX_DISPLAY_NAME_LENGTH = 40;
export const MIN_POLL_OPTIONS = 2;
export const MAX_POLL_OPTIONS = 10;
export const MAX_POLL_PARTICIPANTS = 100;
export const DEFAULT_POLL_TITLE = "What should we read next?";
export const OPEN_LIBRARY_KEY_PATTERN = /^\/works\/OL\d+W$/;

export const coverUrl = (coverId: number, size: "S" | "M" | "L" = "M") =>
  `https://covers.openlibrary.org/b/id/${coverId}-${size}.jpg`;
export const MAX_POLL_TIMES = 8;
