"use client";

import { useActionState, useState } from "react";
import { addBookAction } from "@/app/(signed-in)/shelf/actions";
import {
  type BookDraft,
  BookSearchInput,
} from "@/components/polls/book-search-input";
import { Button } from "@/components/ui/button";
import { FormError } from "@/components/ui/field";

const emptyBook = (): BookDraft => ({
  id: "new-shelf-book",
  title: "",
  author: null,
  openLibraryKey: null,
  coverId: null,
});

// Search Open Library (or type any title), then add it. The new book's page
// opens straight away so notes can start right there.
export function AddBookForm() {
  const [state, action, pending] = useActionState(addBookAction, {});
  const [book, setBook] = useState(emptyBook);

  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="title" value={book.title} />
      <input type="hidden" name="author" value={book.author ?? ""} />
      <input
        type="hidden"
        name="openLibraryKey"
        value={book.openLibraryKey ?? ""}
      />
      <input type="hidden" name="coverId" value={book.coverId ?? ""} />
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="min-w-0 flex-1">
          <BookSearchInput book={book} label="Add a book" onChange={setBook} />
        </div>
        <Button type="submit" disabled={pending || !book.title.trim()}>
          {pending ? "Adding…" : "Add to shelf"}
        </Button>
      </div>
      <FormError>{state.error}</FormError>
    </form>
  );
}
