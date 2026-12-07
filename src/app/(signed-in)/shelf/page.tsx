import type { Metadata } from "next";
import { AddBookForm } from "@/components/shelf/add-book-form";
import { ShelfBookCard } from "@/components/shelf/shelf-book-card";
import { AppPage } from "@/components/ui/app-page";
import { Card } from "@/components/ui/card";
import { requireUser } from "@/lib/auth/session";
import { getShelf } from "@/lib/shelf";
import { SHELF_STATUSES, STATUS_LABELS } from "@/lib/shelf-constants";

export const metadata: Metadata = { title: "My shelf · bookfolk" };

export default async function ShelfPage() {
  const user = await requireUser();
  const books = await getShelf(user.id);

  return (
    <AppPage
      eyebrow="Your reading life"
      title="My shelf"
      description="Books you’re reading, want to read, and have read, with your notes for each."
      className="space-y-10"
    >
      <Card size="compact">
        <AddBookForm />
      </Card>

      {books.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          Your shelf is empty. Add a book above to start keeping notes.
        </p>
      ) : (
        SHELF_STATUSES.map((status) => {
          const group = books.filter((book) => book.status === status);
          if (group.length === 0) return null;
          return (
            <section key={status} aria-labelledby={`shelf-${status}`}>
              <h2
                id={`shelf-${status}`}
                className="flex items-baseline gap-2 text-2xl"
              >
                {STATUS_LABELS[status]}
                <span className="font-sans text-sm text-muted-foreground">
                  {group.length}
                </span>
              </h2>
              <ul className="mt-4 grid gap-4 sm:grid-cols-2">
                {group.map((book) => (
                  <li key={book.id}>
                    <ShelfBookCard book={book} />
                  </li>
                ))}
              </ul>
            </section>
          );
        })
      )}
    </AppPage>
  );
}
