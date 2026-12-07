import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ClubMenu } from "@/components/book-clubs/club-menu";
import { JoinedNotice } from "@/components/book-clubs/joined-notice";
import { BookCover } from "@/components/polls/book-cover";
import { AppPage } from "@/components/ui/app-page";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Eyebrow } from "@/components/ui/eyebrow";
import { requireUser } from "@/lib/auth/session";
import { getBookClubForUser } from "@/lib/book-clubs";
import { getOpenPollsForClub, getWinningBookForClub } from "@/lib/polls/data";
import { isUuid } from "@/lib/uuid";

export default async function BookClubPage({
  params,
  searchParams,
}: {
  params: Promise<{ clubId: string }>;
  searchParams: Promise<{ joined?: string }>;
}) {
  const user = await requireUser();
  const { clubId } = await params;
  if (!isUuid(clubId)) notFound();

  const { joined } = await searchParams;
  // The book lookup doesn't depend on access, so run both together and use
  // the book only if the access check passes.
  const [club, book, openPolls] = await Promise.all([
    getBookClubForUser(user.id, clubId),
    getWinningBookForClub(clubId),
    getOpenPollsForClub(clubId, user.id),
  ]);
  // A deleted club, or one the user left or was removed from, sends them back
  // to their list rather than to a 404.
  if (!club) redirect("/book-clubs");

  return (
    <AppPage
      eyebrow={
        <>
          Your club
          <span
            aria-hidden
            className="mx-3 align-middle text-base leading-none"
          >
            ·
          </span>
          {club.role === "owner" ? "Owner" : "Member"}
        </>
      }
      title={club.name}
      actions={
        <div className="flex items-center gap-2">
          {club.role === "owner" && (
            <Link href={`/plan?club=${club.id}`} className={buttonVariants()}>
              Plan your next read
            </Link>
          )}
          <ClubMenu clubId={club.id} clubName={club.name} role={club.role} />
        </div>
      }
      className="space-y-6"
    >
      {joined === "1" && <JoinedNotice />}
      {openPolls.map((poll) => (
        <Card
          key={poll.id}
          size="compact"
          className="flex flex-wrap items-center justify-between gap-4"
        >
          <div className="min-w-0">
            <Eyebrow className="text-foreground/70">
              Vote on our next read
            </Eyebrow>
            <p className="mt-1 font-serif text-xl">{poll.title}</p>
            <p className="text-sm text-foreground/70">
              {poll.voted
                ? "You’ve voted. You can change your scores until voting closes."
                : "Score the books to help pick what the club reads next."}
            </p>
          </div>
          <Link
            href={`/plan/${poll.id}`}
            className={buttonVariants({ variant: "outline" })}
          >
            {poll.voted ? "View poll" : "Vote now"}
          </Link>
        </Card>
      ))}
      {book && (
        <Card size="compact" className="flex items-center gap-4">
          <BookCover coverId={book.coverId} title={book.title} size="md" />
          <div className="min-w-0">
            <p className="text-sm text-muted-foreground">Now reading</p>
            <p className="font-serif text-xl leading-snug">{book.title}</p>
            {book.author && (
              <p className="text-sm text-muted-foreground">{book.author}</p>
            )}
          </div>
        </Card>
      )}
    </AppPage>
  );
}
