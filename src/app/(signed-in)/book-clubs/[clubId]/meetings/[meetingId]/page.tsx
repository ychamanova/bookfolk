import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import type { ReactNode } from "react";
import { AddToCalendar } from "@/components/meetings/add-to-calendar";
import {
  EntryForm,
  MeetingDetails,
  RemoveEntryButton,
  RsvpChoice,
} from "@/components/meetings/meeting-forms";
import { TimePoll } from "@/components/meetings/time-poll";
import { BookCover } from "@/components/polls/book-cover";
import { AppPage } from "@/components/ui/app-page";
import { buttonVariants } from "@/components/ui/button";
import { requireUser } from "@/lib/auth/session";
import { getBookClubForUser } from "@/lib/book-clubs";
import { getClubBook, getMeetingPlan, getTimeOptions } from "@/lib/meetings";
import { cn } from "@/lib/utils";
import { isUuid } from "@/lib/uuid";

export const metadata: Metadata = { title: "Plan the meeting · bookfolk" };

// A titled panel on a soft background.
function Panel({
  title,
  count,
  children,
  className,
}: {
  title: string;
  count?: number;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={cn(
        "flex flex-col gap-4 rounded-2xl border border-border bg-card/70 p-5 sm:p-6",
        className,
      )}
    >
      <h2 className="flex items-baseline gap-2 font-serif text-2xl">
        {title}
        {count !== undefined && count > 0 && (
          <span className="font-sans text-sm text-muted-foreground">
            {count}
          </span>
        )}
      </h2>
      {children}
    </section>
  );
}

export default async function MeetingPage({
  params,
}: {
  params: Promise<{ clubId: string; meetingId: string }>;
}) {
  const user = await requireUser();
  const { clubId, meetingId } = await params;
  if (!isUuid(clubId) || !isUuid(meetingId)) notFound();

  const [club, book] = await Promise.all([
    getBookClubForUser(user.id, clubId),
    getClubBook(clubId, meetingId),
  ]);
  if (!club) redirect("/book-clubs");
  // A deleted meeting sends you back to the club.
  if (!book) redirect(`/book-clubs/${clubId}`);

  const [{ people, rsvps, entries }, timeOptions] = await Promise.all([
    getMeetingPlan(clubId, book.id),
    getTimeOptions(book.id),
  ]);
  const isOwner = club.role === "owner";
  const statusOf = new Map(rsvps.map((rsvp) => [rsvp.userId, rsvp.status]));
  const going = people.filter((p) => statusOf.get(p.id) === "going");
  const notGoing = people.filter((p) => statusOf.get(p.id) === "not_going");
  const waiting = people.filter((p) => !statusOf.has(p.id));
  const questions = entries.filter((entry) => entry.kind === "question");
  const items = entries.filter((entry) => entry.kind === "item");

  const removable = (entry: (typeof entries)[number]) =>
    isOwner || entry.userId === user.id;
  const byLine = (entry: (typeof entries)[number]) =>
    entry.userId === user.id ? "You" : entry.name;

  const nameOf = (person: (typeof people)[number]) =>
    person.id === user.id ? "You" : person.name;
  const guestGroups = [
    { label: "Going", people: going },
    { label: "Can’t make it", people: notGoing },
    { label: "Haven’t answered", people: waiting },
  ];
  const myStatus = statusOf.get(user.id) ?? null;

  return (
    <AppPage
      eyebrow={club.name}
      title={book.title}
      back={
        <Link
          href={`/book-clubs/${club.id}`}
          className={buttonVariants({ variant: "ghost", size: "sm" })}
        >
          ← {club.name}
        </Link>
      }
      wide
      className="mx-auto flex max-w-5xl flex-col gap-6"
    >
      {/* The invitation: book, details, and your answer in a footer. */}
      <section className="overflow-hidden rounded-2xl border border-border bg-card/70">
        <div className="grid gap-6 p-5 sm:grid-cols-[auto_minmax(0,1fr)] sm:gap-8 sm:p-6">
          <div className="flex flex-col items-start gap-2">
            <BookCover coverId={book.coverId} title={book.title} size="lg" />
            {book.author && (
              <p className="max-w-24 text-xs text-muted-foreground">
                {book.author}
              </p>
            )}
          </div>
          <div className="flex min-w-0 flex-col gap-4">
            <MeetingDetails
              clubId={club.id}
              meetingId={book.id}
              startsAt={book.startsAt}
              place={book.place}
              canEdit={isOwner}
              fromVote={!book.timeLocked && book.startsAt !== null}
            />
            {book.startsAt && (
              <AddToCalendar
                meetingId={book.id}
                title={`${club.name}: ${book.title}`}
                startsAt={book.startsAt}
                place={book.place}
                details={`Book club meeting for ${book.title}${book.author ? ` by ${book.author}` : ""}.`}
              />
            )}
          </div>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border px-5 py-4 sm:px-6">
          <p className="text-sm font-medium">
            {myStatus === "going"
              ? "You’re going. See you there!"
              : myStatus === "not_going"
                ? "You can’t make this one."
                : "Are you coming?"}
          </p>
          <RsvpChoice clubId={club.id} meetingId={book.id} status={myStatus} />
        </div>
      </section>

      <Panel title="When can everyone make it?" count={timeOptions.length}>
        <TimePoll
          clubId={club.id}
          meetingId={book.id}
          options={timeOptions}
          userId={user.id}
          isOwner={isOwner}
          timeLocked={book.timeLocked}
        />
      </Panel>

      <Panel title="Who’s coming" count={going.length}>
        <div className="grid gap-5 sm:grid-cols-3">
          {guestGroups.map((group) => (
            <div key={group.label}>
              <p className="text-[11px] font-medium tracking-[0.14em] text-muted-foreground uppercase">
                {group.label} · {group.people.length}
              </p>
              {group.people.length === 0 ? (
                <p className="mt-2 text-sm text-muted-foreground">—</p>
              ) : (
                <ul className="mt-2 space-y-1 text-sm">
                  {group.people.map((person) => (
                    <li key={person.id}>{nameOf(person)}</li>
                  ))}
                </ul>
              )}
            </div>
          ))}
        </div>
      </Panel>

      <div className="grid gap-6 lg:grid-cols-2">
        <Panel title="Discussion questions" count={questions.length}>
          {questions.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              No questions yet. Add one to get the talk going.
            </p>
          ) : (
            <ol className="divide-y divide-border">
              {questions.map((entry, index) => (
                <li key={entry.id} className="flex gap-3 py-3">
                  <span className="w-6 shrink-0 font-serif text-lg text-muted-foreground">
                    {index + 1}.
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-serif text-lg leading-snug">
                      {entry.body}
                    </p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {byLine(entry)}
                    </p>
                  </div>
                  {removable(entry) && (
                    <RemoveEntryButton
                      clubId={club.id}
                      meetingId={book.id}
                      entryId={entry.id}
                    />
                  )}
                </li>
              ))}
            </ol>
          )}
          <div className="mt-auto pt-2">
            <EntryForm clubId={club.id} meetingId={book.id} kind="question" />
          </div>
        </Panel>

        <Panel
          title="What we’re bringing"
          count={items.length}
          className="bg-peach/25"
        >
          {items.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Nothing on the list yet. Snacks, drinks, a spare copy?
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {items.map((entry) => (
                <li key={entry.id} className="flex items-baseline gap-3 py-3">
                  <p className="min-w-0 flex-1">
                    <span className="font-hand text-xl">{entry.body}</span>
                    <span className="text-sm text-muted-foreground">
                      {" "}
                      — {byLine(entry)}
                    </span>
                  </p>
                  {removable(entry) && (
                    <RemoveEntryButton
                      clubId={club.id}
                      meetingId={book.id}
                      entryId={entry.id}
                    />
                  )}
                </li>
              ))}
            </ul>
          )}
          <div className="mt-auto pt-2">
            <EntryForm clubId={club.id} meetingId={book.id} kind="item" />
          </div>
        </Panel>
      </div>
    </AppPage>
  );
}
