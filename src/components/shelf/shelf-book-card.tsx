import Link from "next/link";
import { BookCover } from "@/components/polls/book-cover";
import { StarDisplay } from "@/components/shelf/star-rating";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import type { ShelfBookSummary } from "@/lib/shelf";
import { progressPercent, STATUS_LABELS } from "@/lib/shelf-constants";

export function ShelfBookCard({ book }: { book: ShelfBookSummary }) {
  const progress =
    book.status === "reading"
      ? progressPercent(book.currentPage, book.totalPages)
      : null;

  return (
    <Link
      href={`/shelf/${book.id}`}
      className="group block h-full rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
    >
      <Card
        size="compact"
        className="flex h-full gap-4 transition-colors group-hover:bg-muted/50"
      >
        <BookCover coverId={book.coverId} title={book.title} size="md" />
        <div className="flex min-w-0 flex-1 flex-col">
          <p className="line-clamp-2 font-serif text-lg leading-snug">
            {book.title}
          </p>
          {book.author && (
            <p className="truncate text-xs text-muted-foreground">
              {book.author}
            </p>
          )}
          <div className="mt-auto flex flex-wrap items-center gap-2 pt-3">
            <Badge
              variant={book.status === "reading" ? "sage" : "outline"}
              dot={book.status === "reading"}
            >
              {STATUS_LABELS[book.status]}
            </Badge>
            {book.rating && <StarDisplay rating={book.rating} />}
            {book.noteCount > 0 && (
              <span className="text-xs text-muted-foreground">
                {book.noteCount} {book.noteCount === 1 ? "note" : "notes"}
              </span>
            )}
          </div>
          {progress !== null && (
            <div className="mt-3 flex items-center gap-2">
              <Progress value={progress} className="flex-1" />
              <span className="text-[11px] text-muted-foreground">
                {progress}%
              </span>
            </div>
          )}
        </div>
      </Card>
    </Link>
  );
}
