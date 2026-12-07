import "server-only";

import {
  and,
  asc,
  count,
  desc,
  eq,
  inArray,
  isNotNull,
  isNull,
  max,
  ne,
  or,
} from "drizzle-orm";
import { db } from "@/lib/db";
import {
  bookClubMembers,
  bookClubs,
  pollParticipants as participants,
  pollOptions,
  polls,
  pollTimeOptions,
  pollTimeVotes,
  pollScores as scores,
} from "@/lib/db/schema";
import {
  DEFAULT_POLL_TITLE,
  MAX_POLL_PARTICIPANTS,
} from "@/lib/polls/constants";
import { type Ballot, tallyScores } from "@/lib/polls/tally";
import { hashToken, newToken } from "@/lib/polls/token";

export type NewPollOption = {
  title: string;
  author: string | null;
  openLibraryKey: string | null;
  coverId: number | null;
};

// With club set, the poll belongs to an existing club from the start: the
// owner organizes it already signed in, the winner becomes the club's current
// book, and voters who sign in join that club instead of starting a new one.
export async function createPoll(input: {
  title: string;
  organizerName: string;
  options: NewPollOption[];
  club?: { id: string; ownerId: string };
  /** A signed-in organizer: the poll is tied to their account. */
  organizerUserId?: string | null;
  /** Suggested meeting times (ISO), voted on alongside the books. */
  times?: string[];
}) {
  const token = newToken();
  const pollId = await db.transaction(async (tx) => {
    const [poll] = await tx
      .insert(polls)
      .values({
        title: input.title,
        ...(input.club && {
          clubId: input.club.id,
          clubStartedAt: new Date().toISOString(),
        }),
      })
      .returning({ id: polls.id });
    if (!poll) throw new Error("Poll insert returned no row");
    await tx.insert(pollOptions).values(
      input.options.map((option, position) => ({
        ...option,
        pollId: poll.id,
        position,
      })),
    );
    if (input.times?.length) {
      await tx
        .insert(pollTimeOptions)
        .values(input.times.map((startsAt) => ({ pollId: poll.id, startsAt })))
        .onConflictDoNothing();
    }
    await tx.insert(participants).values({
      pollId: poll.id,
      displayName: input.organizerName,
      role: "organizer",
      tokenHash: hashToken(token),
      userId: input.club?.ownerId ?? input.organizerUserId ?? null,
    });
    return poll.id;
  });
  return { pollId, token };
}

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

// A browser identifies its participant with either its own cookie token or,
// for the organizer on another device, the private resume key.
const participantForToken = (pollId: string, tokenHash: string) =>
  and(
    eq(participants.pollId, pollId),
    or(
      eq(participants.tokenHash, tokenHash),
      eq(participants.resumeKeyHash, tokenHash),
    ),
  );

// Narrows a poll's participants to the (at most two) rows that could be this
// viewer, so findViewer picks between them without loading the whole poll.
function viewerCandidates(
  pollId: string,
  tokenHash: string | null,
  userId: string | null,
) {
  const matches = [
    userId ? eq(participants.userId, userId) : undefined,
    tokenHash ? eq(participants.tokenHash, tokenHash) : undefined,
    tokenHash ? eq(participants.resumeKeyHash, tokenHash) : undefined,
  ];
  return and(eq(participants.pollId, pollId), or(...matches));
}

// A signed-in viewer is matched by account first, so their ballot follows
// them across devices; anyone else by their cookie token or resume key.
function findViewer<
  T extends {
    tokenHash: string;
    resumeKeyHash: string | null;
    userId: string | null;
  },
>(people: T[], tokenHash: string | null, userId: string | null) {
  if (userId) {
    const own = people.find((person) => person.userId === userId);
    if (own) return own;
  }
  if (!tokenHash) return undefined;
  return people.find(
    (person) =>
      (person.tokenHash === tokenHash || person.resumeKeyHash === tokenHash) &&
      (!userId || person.userId === null || person.userId === userId),
  );
}

async function getBallots(
  pollId: string,
  executor: Transaction | typeof db = db,
) {
  const rows = await executor
    .select({
      participantId: scores.participantId,
      optionId: scores.optionId,
      score: scores.score,
    })
    .from(scores)
    .innerJoin(participants, eq(participants.id, scores.participantId))
    .where(eq(participants.pollId, pollId));
  const ballots = new Map<string, Ballot>();
  for (const row of rows) {
    const ballot = ballots.get(row.participantId) ?? {};
    ballot[row.optionId] = row.score;
    ballots.set(row.participantId, ballot);
  }
  return [...ballots.values()];
}

export async function getPollView(
  pollId: string,
  tokenHash: string | null,
  userId: string | null = null,
) {
  const [poll] = await db.select().from(polls).where(eq(polls.id, pollId));
  if (!poll) return null;

  const [options, people, timeOptions] = await Promise.all([
    db
      .select()
      .from(pollOptions)
      .where(eq(pollOptions.pollId, pollId))
      .orderBy(asc(pollOptions.position)),
    db
      .select({
        id: participants.id,
        displayName: participants.displayName,
        role: participants.role,
        tokenHash: participants.tokenHash,
        resumeKeyHash: participants.resumeKeyHash,
        userId: participants.userId,
        votedAt: participants.votedAt,
      })
      .from(participants)
      .where(eq(participants.pollId, pollId))
      .orderBy(asc(participants.createdAt)),
    getPollTimes(pollId),
  ]);

  const viewerRow = findViewer(people, tokenHash, userId);
  const viewerTimes = viewerRow
    ? timeOptions
        .filter((option) => option.voterIds.includes(viewerRow.id))
        .map((option) => option.id)
    : [];
  const viewerScores: Ballot = {};
  if (viewerRow) {
    const rows = await db
      .select({ optionId: scores.optionId, score: scores.score })
      .from(scores)
      .where(eq(scores.participantId, viewerRow.id));
    for (const row of rows) viewerScores[row.optionId] = row.score;
  }

  const results =
    poll.status === "closed"
      ? tallyScores(options, await getBallots(pollId))
      : null;

  const organizer = people.find((person) => person.role === "organizer");
  return {
    id: poll.id,
    title: poll.title,
    status: poll.status,
    clubId: poll.clubId,
    clubDeleted: poll.clubStartedAt !== null && poll.clubId === null,
    winnerOptionId: poll.winnerOptionId,
    organizerName: organizer?.displayName ?? "The organizer",
    options,
    // Only names and progress are public. Ballots stay private until close,
    // and tokens are never sent to the browser.
    participants: people.map((person) => ({
      id: person.id,
      displayName: person.displayName,
      role: person.role,
      voted: person.votedAt !== null,
    })),
    viewer: viewerRow
      ? {
          id: viewerRow.id,
          displayName: viewerRow.displayName,
          role: viewerRow.role,
          voted: viewerRow.votedAt !== null,
          linked: viewerRow.userId !== null,
          scores: viewerScores,
          times: viewerTimes,
        }
      : null,
    results,
    // Who picked which time stays private; counts show once voting closes.
    times: timeOptions.map((option) => ({
      id: option.id,
      startsAt: option.startsAt,
      votes: poll.status === "closed" ? option.voterIds.length : null,
    })),
    winningTimeId:
      poll.status === "closed"
        ? (pickWinningTime(timeOptions)?.id ?? null)
        : null,
  };
}

export type PollView = NonNullable<Awaited<ReturnType<typeof getPollView>>>;

type BallotResult = { error: string } | { token: string | null };

export async function submitBallot(input: {
  pollId: string;
  tokenHash: string | null;
  /** Set for signed-in voters: the ballot is stored on their account. */
  userId?: string | null;
  displayName: string;
  scores: Ballot;
  /** Ids of the suggested times this voter can make. */
  times?: string[];
}): Promise<BallotResult> {
  return db.transaction(async (tx) => {
    // Locking the poll serializes ballots against closing and the voter cap.
    const [poll] = await tx
      .select({ status: polls.status })
      .from(polls)
      .where(eq(polls.id, input.pollId))
      .for("update");
    if (!poll) return { error: "This poll no longer exists." };
    if (poll.status !== "open") return { error: "Voting has closed." };

    const options = await tx
      .select({ id: pollOptions.id })
      .from(pollOptions)
      .where(eq(pollOptions.pollId, input.pollId));
    const values = options.map(({ id }) => ({
      optionId: id,
      score: input.scores[id] ?? 0,
    }));
    if (values.every(({ score }) => score === 0)) {
      return { error: "Score at least one book." };
    }

    const userId = input.userId ?? null;
    const candidates = await tx
      .select({
        id: participants.id,
        tokenHash: participants.tokenHash,
        resumeKeyHash: participants.resumeKeyHash,
        userId: participants.userId,
      })
      .from(participants)
      .where(viewerCandidates(input.pollId, input.tokenHash, userId));
    const participant = findViewer(candidates, input.tokenHash, userId);

    let token: string | null = null;
    let participantId: string;
    if (participant) {
      participantId = participant.id;
      await tx
        .update(participants)
        .set({
          displayName: input.displayName,
          votedAt: new Date().toISOString(),
          // Adopts an anonymous ballot from this browser into the account.
          ...(userId && { userId }),
        })
        .where(eq(participants.id, participant.id));
    } else {
      const [{ total }] = await tx
        .select({ total: count() })
        .from(participants)
        .where(eq(participants.pollId, input.pollId));
      if (total >= MAX_POLL_PARTICIPANTS) {
        return { error: "This poll has reached its voter limit." };
      }
      token = newToken();
      const [inserted] = await tx
        .insert(participants)
        .values({
          pollId: input.pollId,
          displayName: input.displayName,
          role: "voter",
          tokenHash: hashToken(token),
          userId,
          votedAt: new Date().toISOString(),
        })
        .returning({ id: participants.id });
      if (!inserted) throw new Error("Participant insert returned no row");
      participantId = inserted.id;
    }

    await tx.delete(scores).where(eq(scores.participantId, participantId));
    await tx
      .insert(scores)
      .values(values.map((value) => ({ ...value, participantId })));

    // Replace this voter's times with the ones they ticked (this poll's only).
    await tx
      .delete(pollTimeVotes)
      .where(eq(pollTimeVotes.participantId, participantId));
    if (input.times?.length) {
      const valid = await tx
        .select({ id: pollTimeOptions.id })
        .from(pollTimeOptions)
        .where(
          and(
            eq(pollTimeOptions.pollId, input.pollId),
            inArray(pollTimeOptions.id, input.times),
          ),
        );
      if (valid.length > 0) {
        await tx
          .insert(pollTimeVotes)
          .values(valid.map(({ id }) => ({ participantId, timeOptionId: id })));
      }
    }
    return { token };
  });
}

export async function closePoll(
  pollId: string,
  tokenHash: string | null,
  userId: string | null = null,
): Promise<{ error?: string }> {
  if (!tokenHash && !userId) {
    return { error: "Only the organizer can close voting." };
  }
  return db.transaction(async (tx) => {
    const [poll] = await tx
      .select({ status: polls.status })
      .from(polls)
      .where(eq(polls.id, pollId))
      .for("update");
    if (!poll) return { error: "This poll no longer exists." };

    const people = await tx
      .select({
        tokenHash: participants.tokenHash,
        resumeKeyHash: participants.resumeKeyHash,
        userId: participants.userId,
        role: participants.role,
      })
      .from(participants)
      .where(viewerCandidates(pollId, tokenHash, userId));
    if (findViewer(people, tokenHash, userId)?.role !== "organizer") {
      return { error: "Only the organizer can close voting." };
    }
    if (poll.status !== "open") return {};

    const options = await tx
      .select({ id: pollOptions.id, position: pollOptions.position })
      .from(pollOptions)
      .where(eq(pollOptions.pollId, pollId));
    const ballots = await getBallots(pollId, tx);
    if (ballots.length === 0) return { error: "Nobody has voted yet." };

    const [winner] = tallyScores(options, ballots);
    await tx
      .update(polls)
      .set({
        status: "closed",
        closedAt: new Date().toISOString(),
        winnerOptionId: winner?.optionId ?? null,
      })
      .where(eq(polls.id, pollId));
    return {};
  });
}

// Deletes a poll with its books, ballots and times (ON DELETE CASCADE). Only
// the organizer can: by account (club owners) or by their cookie/resume key.
// Returns the poll's club, if any, so the caller can refresh it.
export async function deletePoll(
  pollId: string,
  tokenHash: string | null,
  userId: string | null = null,
): Promise<{ error: string } | { clubId: string | null }> {
  if (!tokenHash && !userId) {
    return { error: "Only the organizer can delete this poll." };
  }
  return db.transaction(async (tx) => {
    const [poll] = await tx
      .select({ clubId: polls.clubId })
      .from(polls)
      .where(eq(polls.id, pollId))
      .for("update");
    if (!poll) return { error: "This poll no longer exists." };
    const people = await tx
      .select({
        tokenHash: participants.tokenHash,
        resumeKeyHash: participants.resumeKeyHash,
        userId: participants.userId,
        role: participants.role,
      })
      .from(participants)
      .where(viewerCandidates(pollId, tokenHash, userId));
    if (findViewer(people, tokenHash, userId)?.role !== "organizer") {
      return { error: "Only the organizer can delete this poll." };
    }
    await tx.delete(polls).where(eq(polls.id, pollId));
    return { clubId: poll.clubId };
  });
}

export type ClaimResult =
  | { status: "joined"; clubId: string }
  | { status: "waiting" }
  | { status: "error"; error: string };

// Links a participant to a signed-in user. The organizer's claim creates the
// club and adds every voter who linked earlier; later voters are added one at
// a time when they claim. A ballot joins the club at most once, so leaving
// sticks. Calling it again is otherwise harmless.
export async function claimPoll(
  userId: string,
  pollId: string,
  tokenHash: string | null,
): Promise<ClaimResult> {
  const wrongDevice = {
    status: "error",
    error: "Open the poll on the device you voted from, then try again.",
  } as const;
  if (!tokenHash) return wrongDevice;
  return db.transaction(async (tx) => {
    const [poll] = await tx
      .select()
      .from(polls)
      .where(eq(polls.id, pollId))
      .for("update");
    if (!poll) return { status: "error", error: "This poll no longer exists." };
    if (poll.status !== "closed") {
      return { status: "error", error: "Voting is still open." };
    }
    if (poll.clubStartedAt && !poll.clubId) {
      return {
        status: "error",
        error: "The book club from this poll was deleted.",
      };
    }

    const [participant] = await tx
      .select()
      .from(participants)
      .where(participantForToken(pollId, tokenHash));
    if (!participant) return wrongDevice;
    if (participant.userId && participant.userId !== userId) {
      return {
        status: "error",
        error: "This ballot is already linked to another account.",
      };
    }

    // One ballot per account in each poll. If this account already linked a
    // different ballot, keep that one, unless this is the organizer's: the
    // organizer role wins so the club can be started. (Once a club exists the
    // organizer ballot is already linked, so a move only happens before that.)
    const [alreadyLinked] = await tx
      .select()
      .from(participants)
      .where(
        and(eq(participants.pollId, pollId), eq(participants.userId, userId)),
      );
    let linked = alreadyLinked ?? participant;
    if (!alreadyLinked) {
      await tx
        .update(participants)
        .set({ userId })
        .where(eq(participants.id, participant.id));
    } else if (
      alreadyLinked.id !== participant.id &&
      participant.role === "organizer"
    ) {
      await tx
        .update(participants)
        .set({ userId: null })
        .where(eq(participants.id, alreadyLinked.id));
      await tx
        .update(participants)
        .set({ userId })
        .where(eq(participants.id, participant.id));
      linked = participant;
    }

    const now = new Date().toISOString();
    if (linked.role === "organizer") {
      if (poll.clubId) return { status: "joined", clubId: poll.clubId };
      const name =
        poll.title !== DEFAULT_POLL_TITLE
          ? poll.title
          : `${linked.displayName}’s book club`;
      const [club] = await tx
        .insert(bookClubs)
        .values({ name, ownerId: userId })
        .returning({ id: bookClubs.id });
      if (!club) throw new Error("Book club insert returned no row");
      await tx
        .update(polls)
        .set({ clubId: club.id, clubStartedAt: now })
        .where(eq(polls.id, pollId));
      // Bring along every voter who signed in while waiting.
      const waiting = await tx
        .update(participants)
        .set({ clubJoinedAt: now })
        .where(
          and(
            eq(participants.pollId, pollId),
            eq(participants.role, "voter"),
            isNotNull(participants.userId),
            ne(participants.userId, userId),
            isNull(participants.clubJoinedAt),
          ),
        )
        .returning({ userId: participants.userId });
      const memberIds = waiting.flatMap((row) =>
        row.userId ? [row.userId] : [],
      );
      if (memberIds.length > 0) {
        await tx
          .insert(bookClubMembers)
          .values(memberIds.map((id) => ({ clubId: club.id, userId: id })))
          .onConflictDoNothing({
            target: [bookClubMembers.clubId, bookClubMembers.userId],
          });
      }
      return { status: "joined", clubId: club.id };
    }

    const clubId = poll.clubId;
    if (!clubId) return { status: "waiting" };
    const [club] = await tx
      .select({ ownerId: bookClubs.ownerId })
      .from(bookClubs)
      .where(eq(bookClubs.id, clubId));
    if (!club) return { status: "error", error: "This club no longer exists." };
    if (club.ownerId === userId) return { status: "joined", clubId };

    if (linked.clubJoinedAt) {
      const [member] = await tx
        .select({ userId: bookClubMembers.userId })
        .from(bookClubMembers)
        .where(
          and(
            eq(bookClubMembers.clubId, clubId),
            eq(bookClubMembers.userId, userId),
          ),
        );
      return member
        ? { status: "joined", clubId }
        : {
            status: "error",
            error:
              "You left this book club. Ask the owner to invite you again.",
          };
    }
    await tx
      .insert(bookClubMembers)
      .values({ clubId, userId })
      .onConflictDoNothing({
        target: [bookClubMembers.clubId, bookClubMembers.userId],
      });
    await tx
      .update(participants)
      .set({ clubJoinedAt: now })
      .where(eq(participants.id, linked.id));
    return { status: "joined", clubId };
  });
}

// Open polls for a club, newest first, with whether this user has voted.
export async function getOpenPollsForClub(clubId: string, userId: string) {
  const rows = await db
    .select({
      id: polls.id,
      title: polls.title,
      votedAt: participants.votedAt,
    })
    .from(polls)
    .leftJoin(
      participants,
      and(eq(participants.pollId, polls.id), eq(participants.userId, userId)),
    )
    .where(and(eq(polls.clubId, clubId), eq(polls.status, "open")))
    .orderBy(desc(polls.createdAt));
  return rows.map(({ votedAt, ...poll }) => ({
    ...poll,
    voted: votedAt !== null,
  }));
}

export async function getWinningBookForClub(clubId: string) {
  const [book] = await db
    .select({
      title: pollOptions.title,
      author: pollOptions.author,
      coverId: pollOptions.coverId,
      openLibraryKey: pollOptions.openLibraryKey,
      at: polls.closedAt,
      pollId: polls.id,
    })
    .from(polls)
    .innerJoin(pollOptions, eq(pollOptions.id, polls.winnerOptionId))
    .where(and(eq(polls.clubId, clubId), eq(polls.status, "closed")))
    .orderBy(desc(polls.closedAt))
    .limit(1);
  return book ?? null;
}

// Mints a new private resume key for the organizer, replacing any earlier
// one. Returns null unless tokenHash belongs to the organizer.
export async function rotateOrganizerResumeKey(
  pollId: string,
  tokenHash: string | null,
) {
  if (!tokenHash) return null;
  const key = newToken();
  const updated = await db
    .update(participants)
    .set({ resumeKeyHash: hashToken(key) })
    .where(
      and(
        participantForToken(pollId, tokenHash),
        eq(participants.role, "organizer"),
      ),
    )
    .returning({ id: participants.id });
  return updated.length > 0 ? key : null;
}

export async function pollHasResumeKey(pollId: string, keyHash: string) {
  const [row] = await db
    .select({ id: participants.id })
    .from(participants)
    .where(
      and(
        eq(participants.pollId, pollId),
        eq(participants.resumeKeyHash, keyHash),
      ),
    );
  return Boolean(row);
}

// A cheap fingerprint of what the open-poll page shows, so viewers only
// re-render when a vote, a new participant, or closing actually happened.
export async function getPollVersion(pollId: string) {
  const [row] = await db
    .select({
      status: polls.status,
      participants: count(participants.id),
      lastVote: max(participants.votedAt),
    })
    .from(polls)
    .leftJoin(participants, eq(participants.pollId, polls.id))
    .where(eq(polls.id, pollId))
    .groupBy(polls.id);
  return row ? `${row.status}:${row.participants}:${row.lastVote ?? ""}` : null;
}

// A poll's suggested times, earliest first, with the participants who can
// make each.
export async function getPollTimes(pollId: string) {
  const [options, votes] = await Promise.all([
    db
      .select({ id: pollTimeOptions.id, startsAt: pollTimeOptions.startsAt })
      .from(pollTimeOptions)
      .where(eq(pollTimeOptions.pollId, pollId))
      .orderBy(asc(pollTimeOptions.startsAt)),
    db
      .select({
        timeOptionId: pollTimeVotes.timeOptionId,
        participantId: pollTimeVotes.participantId,
        userId: participants.userId,
      })
      .from(pollTimeVotes)
      .innerJoin(participants, eq(participants.id, pollTimeVotes.participantId))
      .where(eq(participants.pollId, pollId)),
  ]);
  return options.map((option) => {
    const mine = votes.filter((vote) => vote.timeOptionId === option.id);
    return {
      ...option,
      voterIds: mine.map((vote) => vote.participantId),
      // Accounts that voted, for carrying votes over to the club's meeting.
      voterUserIds: mine.flatMap((vote) => (vote.userId ? [vote.userId] : [])),
    };
  });
}

// Most votes wins; options arrive earliest first, so ties go to the earliest.
export function pickWinningTime<T extends { voterIds: string[] }>(
  options: T[],
): T | null {
  let best: T | null = null;
  for (const option of options) {
    if (option.voterIds.length === 0) continue;
    if (!best || option.voterIds.length > best.voterIds.length) best = option;
  }
  return best;
}
