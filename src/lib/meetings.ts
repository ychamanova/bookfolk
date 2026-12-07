import "server-only";

import { and, asc, desc, eq, inArray, sql } from "drizzle-orm";
import type { BookInput } from "@/lib/books";
import { db } from "@/lib/db";
import { authUsers } from "@/lib/db/auth-schema";
import {
  bookClubMembers,
  bookClubs,
  clubMeetings,
  meetingEntries,
  meetingRsvps,
  meetingTimeOptions,
  meetingTimeVotes,
  shelfBooks,
} from "@/lib/db/schema";
import {
  getPollTimes,
  getWinningBookForClub,
  pickWinningTime,
} from "@/lib/polls/data";

export type RsvpStatus = "going" | "not_going";
export type EntryKind = "question" | "item";

// A stable key so the same book can't be added to a club twice.
export const bookKeyOf = (book: {
  title: string;
  openLibraryKey: string | null;
}) => book.openLibraryKey ?? `title:${book.title.toLowerCase()}`;

const inClub = (clubId: string, meetingId: string) =>
  and(eq(clubMeetings.id, meetingId), eq(clubMeetings.clubId, clubId));

// Adds a book to the club's list (a meeting to plan around it) and puts it
// on every member's shelf, the owner's too, as "Reading". Someone who already
// has the book keeps their entry: "Want to read" moves to "Reading", anything
// else is left alone. Adding a book that's already on the list returns the
// existing one. Callers check that the user owns the club.
export async function addClubBook(clubId: string, book: BookInput) {
  const bookKey = bookKeyOf(book);
  return db.transaction(async (tx) => {
    const [created] = await tx
      .insert(clubMeetings)
      .values({ clubId, bookKey, ...book })
      .onConflictDoNothing()
      .returning({ id: clubMeetings.id });
    if (!created) {
      const [existing] = await tx
        .select({ id: clubMeetings.id })
        .from(clubMeetings)
        .where(
          and(
            eq(clubMeetings.clubId, clubId),
            eq(clubMeetings.bookKey, bookKey),
          ),
        );
      if (!existing) throw new Error("Club book insert returned no row");
      return existing.id;
    }

    const [owner] = await tx
      .select({ id: bookClubs.ownerId })
      .from(bookClubs)
      .where(eq(bookClubs.id, clubId));
    const memberRows = await tx
      .select({ userId: bookClubMembers.userId })
      .from(bookClubMembers)
      .where(eq(bookClubMembers.clubId, clubId));
    const userIds = [
      ...new Set([
        ...(owner ? [owner.id] : []),
        ...memberRows.map((m) => m.userId),
      ]),
    ];
    if (userIds.length === 0) return created.id;

    // The same book already on a shelf: matched by Open Library key when we
    // have one, otherwise by title (case-insensitive).
    const sameBook = book.openLibraryKey
      ? eq(shelfBooks.openLibraryKey, book.openLibraryKey)
      : sql`lower(${shelfBooks.title}) = lower(${book.title})`;
    const existing = await tx
      .select({
        id: shelfBooks.id,
        userId: shelfBooks.userId,
        status: shelfBooks.status,
      })
      .from(shelfBooks)
      .where(and(inArray(shelfBooks.userId, userIds), sameBook));

    const toStart = existing
      .filter((row) => row.status === "want")
      .map((row) => row.id);
    if (toStart.length > 0) {
      await tx
        .update(shelfBooks)
        .set({
          status: "reading",
          startedAt: sql`now()`,
          updatedAt: sql`now()`,
        })
        .where(inArray(shelfBooks.id, toStart));
    }
    const hasIt = new Set(existing.map((row) => row.userId));
    const missing = userIds.filter((id) => !hasIt.has(id));
    if (missing.length > 0) {
      await tx
        .insert(shelfBooks)
        .values(
          missing.map((userId) => ({
            ...book,
            userId,
            status: "reading" as const,
            startedAt: sql`now()`,
          })),
        )
        .onConflictDoNothing();
    }
    return created.id;
  });
}

// The club's books, soonest meeting first; unscheduled ones after, newest
// first.
export async function getClubBooks(clubId: string) {
  return db
    .select({
      id: clubMeetings.id,
      title: clubMeetings.title,
      author: clubMeetings.author,
      coverId: clubMeetings.coverId,
      startsAt: clubMeetings.startsAt,
      place: clubMeetings.place,
    })
    .from(clubMeetings)
    .where(eq(clubMeetings.clubId, clubId))
    .orderBy(
      sql`${clubMeetings.startsAt} ASC NULLS LAST`,
      desc(clubMeetings.createdAt),
    );
}

// The latest poll winner, if it isn't on the club's list yet.
export async function getUnplannedPollWinner(clubId: string) {
  const winner = await getWinningBookForClub(clubId);
  if (!winner) return null;
  const [planned] = await db
    .select({ id: clubMeetings.id })
    .from(clubMeetings)
    .where(
      and(
        eq(clubMeetings.clubId, clubId),
        eq(clubMeetings.bookKey, bookKeyOf(winner)),
      ),
    );
  return planned ? null : winner;
}

export async function getClubBook(clubId: string, meetingId: string) {
  const [meeting] = await db
    .select({
      id: clubMeetings.id,
      title: clubMeetings.title,
      author: clubMeetings.author,
      coverId: clubMeetings.coverId,
      startsAt: clubMeetings.startsAt,
      timeLocked: clubMeetings.timeLocked,
      place: clubMeetings.place,
    })
    .from(clubMeetings)
    .where(inClub(clubId, meetingId));
  return meeting ?? null;
}

// Callers check that the user owns the club. Questions, RSVPs and the
// bring-list go with it (ON DELETE CASCADE). Members' shelves are untouched.
export async function deleteClubBook(clubId: string, meetingId: string) {
  const deleted = await db
    .delete(clubMeetings)
    .where(inClub(clubId, meetingId))
    .returning({ id: clubMeetings.id });
  return deleted.length > 0;
}

// Everyone in the club, RSVPs and entries for one meeting.
export async function getMeetingPlan(clubId: string, meetingId: string) {
  const [people, rsvps, entries] = await Promise.all([
    db
      .select({ id: authUsers.id, name: authUsers.name })
      .from(authUsers)
      .where(
        sql`${authUsers.id} IN (
          SELECT ${bookClubs.ownerId} FROM ${bookClubs} WHERE ${bookClubs.id} = ${clubId}
          UNION
          SELECT ${bookClubMembers.userId} FROM ${bookClubMembers} WHERE ${bookClubMembers.clubId} = ${clubId}
        )`,
      )
      .orderBy(asc(authUsers.name)),
    db
      .select({ userId: meetingRsvps.userId, status: meetingRsvps.status })
      .from(meetingRsvps)
      .where(eq(meetingRsvps.meetingId, meetingId)),
    db
      .select({
        id: meetingEntries.id,
        kind: meetingEntries.kind,
        body: meetingEntries.body,
        userId: meetingEntries.userId,
        name: authUsers.name,
      })
      .from(meetingEntries)
      .innerJoin(authUsers, eq(authUsers.id, meetingEntries.userId))
      .where(eq(meetingEntries.meetingId, meetingId))
      .orderBy(asc(meetingEntries.createdAt)),
  ]);
  return { people, rsvps, entries };
}

// Callers check that the user owns the club. A time set by hand is kept
// (locked) over the vote; clearing it goes back to following the vote.
export async function setMeetingDetails(
  clubId: string,
  meetingId: string,
  details: { startsAt: string | null; place: string | null },
) {
  const updated = await db
    .update(clubMeetings)
    .set({ ...details, timeLocked: details.startsAt !== null })
    .where(inClub(clubId, meetingId))
    .returning({ id: clubMeetings.id });
  if (updated.length > 0 && details.startsAt === null) {
    await syncVotedTime(meetingId);
  }
  return updated.length > 0;
}

// Owner: drop a hand-set time and use the most-voted time again.
export async function followTimeVote(clubId: string, meetingId: string) {
  const updated = await db
    .update(clubMeetings)
    .set({ timeLocked: false })
    .where(inClub(clubId, meetingId))
    .returning({ id: clubMeetings.id });
  if (updated.length > 0) await syncVotedTime(meetingId);
  return updated.length > 0;
}

// Unless the owner has set the time by hand, the meeting time is the
// proposed time with the most votes (earliest on a tie), or none.
async function syncVotedTime(meetingId: string) {
  const [winner] = await db
    .select({ startsAt: meetingTimeOptions.startsAt })
    .from(meetingTimeOptions)
    .leftJoin(
      meetingTimeVotes,
      eq(meetingTimeVotes.optionId, meetingTimeOptions.id),
    )
    .where(eq(meetingTimeOptions.meetingId, meetingId))
    .groupBy(meetingTimeOptions.id)
    .orderBy(
      desc(sql`count(${meetingTimeVotes.userId})`),
      asc(meetingTimeOptions.startsAt),
    )
    .limit(1);
  await db
    .update(clubMeetings)
    .set({ startsAt: winner?.startsAt ?? null })
    .where(
      and(eq(clubMeetings.id, meetingId), eq(clubMeetings.timeLocked, false)),
    );
}

// Proposed times with their voters, earliest first.
export async function getTimeOptions(meetingId: string) {
  const [options, votes] = await Promise.all([
    db
      .select({
        id: meetingTimeOptions.id,
        startsAt: meetingTimeOptions.startsAt,
        proposedBy: meetingTimeOptions.proposedBy,
      })
      .from(meetingTimeOptions)
      .where(eq(meetingTimeOptions.meetingId, meetingId))
      .orderBy(asc(meetingTimeOptions.startsAt)),
    db
      .select({
        optionId: meetingTimeVotes.optionId,
        userId: meetingTimeVotes.userId,
        name: authUsers.name,
      })
      .from(meetingTimeVotes)
      .innerJoin(
        meetingTimeOptions,
        eq(meetingTimeOptions.id, meetingTimeVotes.optionId),
      )
      .innerJoin(authUsers, eq(authUsers.id, meetingTimeVotes.userId))
      .where(eq(meetingTimeOptions.meetingId, meetingId))
      .orderBy(asc(authUsers.name)),
  ]);
  return options.map((option) => ({
    ...option,
    voters: votes.filter((vote) => vote.optionId === option.id),
  }));
}

// Callers check membership. Proposing a time also votes for it; proposing
// one that's already there just adds your vote.
export async function proposeTime(
  meetingId: string,
  userId: string,
  startsAt: string,
) {
  await db.transaction(async (tx) => {
    const [created] = await tx
      .insert(meetingTimeOptions)
      .values({ meetingId, startsAt, proposedBy: userId })
      .onConflictDoNothing()
      .returning({ id: meetingTimeOptions.id });
    const optionId =
      created?.id ??
      (
        await tx
          .select({ id: meetingTimeOptions.id })
          .from(meetingTimeOptions)
          .where(
            and(
              eq(meetingTimeOptions.meetingId, meetingId),
              eq(meetingTimeOptions.startsAt, startsAt),
            ),
          )
      )[0]?.id;
    if (!optionId) throw new Error("Time option insert returned no row");
    await tx
      .insert(meetingTimeVotes)
      .values({ optionId, userId })
      .onConflictDoNothing();
  });
  await syncVotedTime(meetingId);
}

// Callers check membership. Adds or removes your vote for one time.
export async function setTimeVote(
  meetingId: string,
  optionId: string,
  userId: string,
  canMake: boolean,
) {
  const [option] = await db
    .select({ id: meetingTimeOptions.id })
    .from(meetingTimeOptions)
    .where(
      and(
        eq(meetingTimeOptions.id, optionId),
        eq(meetingTimeOptions.meetingId, meetingId),
      ),
    );
  if (!option) return false;
  if (canMake) {
    await db
      .insert(meetingTimeVotes)
      .values({ optionId, userId })
      .onConflictDoNothing();
  } else {
    await db
      .delete(meetingTimeVotes)
      .where(
        and(
          eq(meetingTimeVotes.optionId, optionId),
          eq(meetingTimeVotes.userId, userId),
        ),
      );
  }
  await syncVotedTime(meetingId);
  return true;
}

// Whoever proposed a time can remove it; the owner can remove any.
export async function deleteTimeOption(
  meetingId: string,
  optionId: string,
  userId: string,
  isOwner: boolean,
) {
  const deleted = await db
    .delete(meetingTimeOptions)
    .where(
      and(
        eq(meetingTimeOptions.id, optionId),
        eq(meetingTimeOptions.meetingId, meetingId),
        isOwner ? undefined : eq(meetingTimeOptions.proposedBy, userId),
      ),
    )
    .returning({ id: meetingTimeOptions.id });
  if (deleted.length > 0) await syncVotedTime(meetingId);
  return deleted.length > 0;
}

// Callers check that the user belongs to the club and that the meeting is
// the club's (getClubBook).
export async function setRsvp(
  meetingId: string,
  userId: string,
  status: RsvpStatus,
) {
  await db
    .insert(meetingRsvps)
    .values({ meetingId, userId, status })
    .onConflictDoUpdate({
      target: [meetingRsvps.meetingId, meetingRsvps.userId],
      set: { status, updatedAt: sql`now()` },
    });
}

// Same checks as setRsvp.
export async function addMeetingEntry(
  meetingId: string,
  userId: string,
  kind: EntryKind,
  body: string,
) {
  await db.insert(meetingEntries).values({ meetingId, userId, kind, body });
}

// People remove their own entries; the owner can remove anyone's.
export async function deleteMeetingEntry(
  meetingId: string,
  entryId: string,
  userId: string,
  isOwner: boolean,
) {
  const deleted = await db
    .delete(meetingEntries)
    .where(
      and(
        eq(meetingEntries.id, entryId),
        eq(meetingEntries.meetingId, meetingId),
        isOwner ? undefined : eq(meetingEntries.userId, userId),
      ),
    )
    .returning({ id: meetingEntries.id });
  return deleted.length > 0;
}

// Carries a book poll's suggested times over to the winning book's meeting,
// with the votes of everyone who voted signed in, so the meeting starts with
// the winning time. Skipped if the meeting already has times or a time the
// owner set by hand.
export async function seedMeetingTimesFromPoll(
  meetingId: string,
  pollId: string,
  ownerId: string,
) {
  const [meeting] = await db
    .select({ timeLocked: clubMeetings.timeLocked })
    .from(clubMeetings)
    .where(eq(clubMeetings.id, meetingId));
  if (!meeting || meeting.timeLocked) return;
  const [existing] = await db
    .select({ id: meetingTimeOptions.id })
    .from(meetingTimeOptions)
    .where(eq(meetingTimeOptions.meetingId, meetingId))
    .limit(1);
  if (existing) return;

  const pollTimes = await getPollTimes(pollId);
  if (pollTimes.length === 0) return;
  await db.transaction(async (tx) => {
    for (const time of pollTimes) {
      const [option] = await tx
        .insert(meetingTimeOptions)
        .values({ meetingId, startsAt: time.startsAt, proposedBy: ownerId })
        .onConflictDoNothing()
        .returning({ id: meetingTimeOptions.id });
      const voters = [...new Set(time.voterUserIds)];
      if (option && voters.length > 0) {
        await tx
          .insert(meetingTimeVotes)
          .values(voters.map((userId) => ({ optionId: option.id, userId })))
          .onConflictDoNothing();
      }
    }
  });
  // Start on the poll's winning time, counting every voter (including any
  // who weren't signed in). Later votes on the meeting page take over.
  const winner = pickWinningTime(pollTimes);
  if (winner) {
    await db
      .update(clubMeetings)
      .set({ startsAt: winner.startsAt })
      .where(
        and(eq(clubMeetings.id, meetingId), eq(clubMeetings.timeLocked, false)),
      );
  } else {
    await syncVotedTime(meetingId);
  }
}
