import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import {
  AddClubBookButton,
  DeleteClubBookButton,
  PlanPollWinnerButton,
} from "@/components/book-clubs/club-book-controls";
import { ClubMenu } from "@/components/book-clubs/club-menu";
import { JoinedNotice } from "@/components/book-clubs/joined-notice";
import { MeetingTime } from "@/components/meetings/meeting-forms";
import { BookCover } from "@/components/polls/book-cover";
import { DeletePollButton } from "@/components/polls/delete-poll-button";
import { AppPage } from "@/components/ui/app-page";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Eyebrow } from "@/components/ui/eyebrow";
import { requireUser } from "@/lib/auth/session";
import { getBookClubForUser } from "@/lib/book-clubs";
import { getClubBooks, getUnplannedPollWinner } from "@/lib/meetings";
import { getOpenPollsForClub } from "@/lib/polls/data";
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
  // The book lookups don't depend on access, so run them together and use
  // them only if the access check passes.
  const [club, books, pollWinner, openPolls] = await Promise.all([
    getBookClubForUser(user.id, clubId),
    getClubBooks(clubId),
    getUnplannedPollWinner(clubId),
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
        <div className="flex flex-wrap items-center justify-end gap-2">
          {club.role === "owner" && (
            <>
              <AddClubBookButton clubId={club.id} />
              <Link href={`/plan?club=${club.id}`} className={buttonVariants()}>
                Plan your next read
              </Link>
            </>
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
          <div className="flex items-center gap-2">
            <Link
              href={`/plan/${poll.id}`}
              className={buttonVariants({ variant: "outline" })}
            >
              {poll.voted ? "View poll" : "Vote now"}
            </Link>
            {club.role === "owner" && (
              <div className="flex items-center self-stretch border-l border-border pl-2">
                <DeletePollButton
                  pollId={poll.id}
                  title={poll.title}
                  variant="icon"
                />
              </div>
            )}
          </div>
        </Card>
      ))}
      {pollWinner && (
        <Card size="compact" className="flex items-center gap-4">
          <BookCover
            coverId={pollWinner.coverId}
            title={pollWinner.title}
            size="md"
          />
          <div className="min-w-0 flex-1">
            <Eyebrow>The poll picked</Eyebrow>
            <p className="mt-1 font-serif text-xl leading-snug">
              {pollWinner.title}
            </p>
            {pollWinner.author && (
              <p className="text-sm text-muted-foreground">
                {pollWinner.author}
              </p>
            )}
          </div>
          {club.role === "owner" && (
            <div className="flex items-center gap-2">
              <PlanPollWinnerButton clubId={club.id} />
              <div className="flex items-center self-stretch border-l border-border pl-2">
                <DeletePollButton
                  pollId={pollWinner.pollId}
                  title="this poll"
                  variant="icon"
                />
              </div>
            </div>
          )}
        </Card>
      )}

      <section className="space-y-3">
        <Eyebrow>Our books</Eyebrow>
        {books.length === 0 ? (
          <p className="text-sm text-muted-foreground">
            {club.role === "owner"
              ? "No books yet. Add one, or run a poll to choose."
              : "No books yet. The owner will add one or start a poll."}
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {books.map((book) => (
              <li key={book.id}>
                <Card
                  size="compact"
                  className="flex items-center gap-4 transition-colors has-[a:hover]:bg-muted/50"
                >
                  <Link
                    href={`/book-clubs/${club.id}/meetings/${book.id}`}
                    className="flex min-w-0 flex-1 items-center gap-4 rounded-lg outline-none focus-visible:ring-2 focus-visible:ring-ring"
                  >
                    <BookCover
                      coverId={book.coverId}
                      title={book.title}
                      size="md"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="font-serif text-xl leading-snug">
                        {book.title}
                      </p>
                      {book.author && (
                        <p className="text-sm text-muted-foreground">
                          {book.author}
                        </p>
                      )}
                      <p className="mt-1 text-sm">
                        <MeetingTime startsAt={book.startsAt} />
                        {book.place && (
                          <span className="text-muted-foreground">
                            {" "}
                            · {book.place}
                          </span>
                        )}
                      </p>
                    </div>
                    <span
                      className={buttonVariants({
                        variant: "outline",
                        size: "sm",
                        className: "shrink-0",
                      })}
                    >
                      Meeting details →
                    </span>
                  </Link>
                  {club.role === "owner" && (
                    <div className="self-stretch border-l border-border pl-3 flex items-center">
                      <DeleteClubBookButton
                        clubId={club.id}
                        meetingId={book.id}
                        title={book.title}
                      />
                    </div>
                  )}
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>
    </AppPage>
  );
}
