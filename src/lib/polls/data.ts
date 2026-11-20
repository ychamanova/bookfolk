import "server-only";

import { and, asc, count, desc, eq, isNotNull, ne } from "drizzle-orm";
import { db } from "@/lib/db";
import {
  bookClubMembers,
  bookClubs,
  pollParticipants as participants,
  pollOptions,
  polls,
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

export async function createPoll(input: {
  title: string;
  organizerName: string;
  options: NewPollOption[];
}) {
  const token = newToken();
  const pollId = await db.transaction(async (tx) => {
    const [poll] = await tx
      .insert(polls)
      .values({ title: input.title })
      .returning({ id: polls.id });
    if (!poll) throw new Error("Poll insert returned no row");
    await tx.insert(pollOptions).values(
      input.options.map((option, position) => ({
        ...option,
        pollId: poll.id,
        position,
      })),
    );
    await tx.insert(participants).values({
      pollId: poll.id,
      displayName: input.organizerName,
      role: "organizer",
      tokenHash: hashToken(token),
    });
    return poll.id;
  });
  return { pollId, token };
}

type Transaction = Parameters<Parameters<typeof db.transaction>[0]>[0];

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

export async function getPollView(pollId: string, tokenHash: string | null) {
  const [poll] = await db.select().from(polls).where(eq(polls.id, pollId));
  if (!poll) return null;

  const [options, people] = await Promise.all([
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
        userId: participants.userId,
        votedAt: participants.votedAt,
      })
      .from(participants)
      .where(eq(participants.pollId, pollId))
      .orderBy(asc(participants.createdAt)),
  ]);

  const viewerRow = tokenHash
    ? people.find((person) => person.tokenHash === tokenHash)
    : undefined;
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
    winnerOptionId: poll.winnerOptionId,
    organizerName: organizer?.displayName ?? "The organizer",
    options,
    // Only names and progress are public. Ballots stay private until close,
    // and tokens never leave the server.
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
        }
      : null,
    results,
  };
}

export type PollView = NonNullable<Awaited<ReturnType<typeof getPollView>>>;

type BallotResult = { error: string } | { token: string | null };

export async function submitBallot(input: {
  pollId: string;
  tokenHash: string | null;
  displayName: string;
  scores: Ballot;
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

    let [participant] = input.tokenHash
      ? await tx
          .select({ id: participants.id })
          .from(participants)
          .where(
            and(
              eq(participants.pollId, input.pollId),
              eq(participants.tokenHash, input.tokenHash),
            ),
          )
      : [];

    let token: string | null = null;
    if (participant) {
      await tx
        .update(participants)
        .set({
          displayName: input.displayName,
          votedAt: new Date().toISOString(),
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
      [participant] = await tx
        .insert(participants)
        .values({
          pollId: input.pollId,
          displayName: input.displayName,
          role: "voter",
          tokenHash: hashToken(token),
          votedAt: new Date().toISOString(),
        })
        .returning({ id: participants.id });
    }

    await tx.delete(scores).where(eq(scores.participantId, participant.id));
    await tx
      .insert(scores)
      .values(
        values.map((value) => ({ ...value, participantId: participant.id })),
      );
    return { token };
  });
}

export async function closePoll(
  pollId: string,
  tokenHash: string | null,
): Promise<{ error?: string }> {
  if (!tokenHash) return { error: "Only the organizer can close voting." };
  return db.transaction(async (tx) => {
    const [poll] = await tx
      .select({ status: polls.status })
      .from(polls)
      .where(eq(polls.id, pollId))
      .for("update");
    if (!poll) return { error: "This poll no longer exists." };

    const [organizer] = await tx
      .select({ id: participants.id })
      .from(participants)
      .where(
        and(
          eq(participants.pollId, pollId),
          eq(participants.tokenHash, tokenHash),
          eq(participants.role, "organizer"),
        ),
      );
    if (!organizer) return { error: "Only the organizer can close voting." };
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

export type ClaimResult =
  | { status: "joined"; clubId: string }
  | { status: "waiting" }
  | { status: "error"; error: string };

// Links a participant to a signed-in user. The organizer's claim creates the
// club and adds every voter who linked earlier; later voters join directly.
// Calling it again is harmless.
export async function claimPoll(
  userId: string,
  pollId: string,
  tokenHash: string | null,
): Promise<ClaimResult> {
  if (!tokenHash) {
    return {
      status: "error",
      error: "Open the poll on the device you voted from, then try again.",
    };
  }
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

    const [participant] = await tx
      .select()
      .from(participants)
      .where(
        and(
          eq(participants.pollId, pollId),
          eq(participants.tokenHash, tokenHash),
        ),
      );
    if (!participant) {
      return {
        status: "error",
        error: "Open the poll on the device you voted from, then try again.",
      };
    }
    if (participant.userId && participant.userId !== userId) {
      return {
        status: "error",
        error: "This ballot is already linked to another account.",
      };
    }

    // One account per poll: if this user already linked a different ballot
    // (for example from another device), keep that one.
    const [alreadyLinked] = await tx
      .select({ id: participants.id, role: participants.role })
      .from(participants)
      .where(
        and(eq(participants.pollId, pollId), eq(participants.userId, userId)),
      );
    if (!alreadyLinked) {
      await tx
        .update(participants)
        .set({ userId })
        .where(eq(participants.id, participant.id));
    }
    const role =
      participant.role === "organizer" || alreadyLinked?.role === "organizer"
        ? "organizer"
        : "voter";

    let clubId = poll.clubId;
    if (role === "organizer" && !clubId) {
      const organizerName =
        participant.role === "organizer" ? participant.displayName : null;
      const name =
        poll.title !== DEFAULT_POLL_TITLE || !organizerName
          ? poll.title
          : `${organizerName}’s book club`;
      const [club] = await tx
        .insert(bookClubs)
        .values({ name, ownerId: userId })
        .returning({ id: bookClubs.id });
      if (!club) throw new Error("Book club insert returned no row");
      clubId = club.id;
      await tx.update(polls).set({ clubId }).where(eq(polls.id, pollId));
    }
    if (!clubId) return { status: "waiting" };

    const [club] = await tx
      .select({ ownerId: bookClubs.ownerId })
      .from(bookClubs)
      .where(eq(bookClubs.id, clubId));
    if (!club) return { status: "error", error: "This club no longer exists." };

    const linked = await tx
      .select({ userId: participants.userId })
      .from(participants)
      .where(
        and(
          eq(participants.pollId, pollId),
          isNotNull(participants.userId),
          ne(participants.userId, club.ownerId),
        ),
      );
    const memberIds = linked.flatMap(({ userId }) => (userId ? [userId] : []));
    if (memberIds.length > 0) {
      await tx
        .insert(bookClubMembers)
        .values(memberIds.map((id) => ({ clubId, userId: id })))
        .onConflictDoNothing({
          target: [bookClubMembers.clubId, bookClubMembers.userId],
        });
    }
    return { status: "joined", clubId };
  });
}

export async function getWinningBookForClub(clubId: string) {
  const [book] = await db
    .select({
      title: pollOptions.title,
      author: pollOptions.author,
      coverId: pollOptions.coverId,
    })
    .from(polls)
    .innerJoin(pollOptions, eq(pollOptions.id, polls.winnerOptionId))
    .where(and(eq(polls.clubId, clubId), eq(polls.status, "closed")))
    .orderBy(desc(polls.closedAt))
    .limit(1);
  return book ?? null;
}

export async function pollHasParticipantToken(
  pollId: string,
  tokenHash: string,
) {
  const [row] = await db
    .select({ id: participants.id })
    .from(participants)
    .where(
      and(
        eq(participants.pollId, pollId),
        eq(participants.tokenHash, tokenHash),
      ),
    );
  return Boolean(row);
}
