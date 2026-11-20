import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import nextEnv from "@next/env";

nextEnv.loadEnvConfig(process.cwd());
// Never run fixture writes against the app's configured database.
const testUrl = process.env.TEST_DATABASE_URL;
assert(testUrl, "Set TEST_DATABASE_URL to an isolated Neon branch.");
assert.notEqual(
  new URL(testUrl).hostname.replace("-pooler.", "."),
  new URL(process.env.DATABASE_URL ?? testUrl).hostname.replace(
    "-pooler.",
    ".",
  ),
  "Tests require a database branch separate from the app database.",
);
process.env.DATABASE_URL = testUrl;
const { pool } = await import("../src/lib/db");
async function query(text: string, values: unknown[] = []) {
  return (await pool.query(text, values)).rows;
}
const polls = await import("../src/lib/polls/data");
const { hashToken } = await import("../src/lib/polls/token");
const clubs = await import("../src/lib/book-clubs");

const suffix = randomUUID();
const organizerUser = randomUUID();
const earlyVoterUser = randomUUID();
const lateVoterUser = randomUUID();
const userIds = [organizerUser, earlyVoterUser, lateVoterUser];
let pollId: string | undefined;
let secondPollId: string | undefined;
let secondClubId: string | undefined;
let clubId: string | undefined;

try {
  for (const id of userIds) {
    await query(
      `INSERT INTO neon_auth."user" (id, name, email, "emailVerified", "updatedAt")
       VALUES ($1::uuid, 'Poll test', $2, true, now())`,
      [id, `${id}.${suffix}@example.invalid`],
    );
  }

  const created = await polls.createPoll({
    title: `Poll test ${suffix}`.slice(0, 80),
    organizerName: "Olive",
    options: [
      {
        title: "Dune",
        author: "Frank Herbert",
        openLibraryKey: null,
        coverId: null,
      },
      { title: "Emma", author: null, openLibraryKey: null, coverId: null },
      { title: "Beloved", author: null, openLibraryKey: null, coverId: null },
    ],
  });
  pollId = created.pollId;
  const organizerHash = hashToken(created.token);

  const view = await polls.getPollView(pollId, organizerHash);
  assert(view);
  assert.equal(view.viewer?.role, "organizer");
  assert.equal(view.options.length, 3);
  const [dune, emma, beloved] = view.options.map((option) => option.id);

  // Closing needs at least one ballot, and only the organizer can close.
  assert.equal(
    (await polls.closePoll(pollId, organizerHash)).error,
    "Nobody has voted yet.",
  );
  assert(
    "error" in
      (await polls.submitBallot({
        pollId,
        tokenHash: null,
        displayName: "Zero",
        scores: {},
      })),
  );

  const ann = await polls.submitBallot({
    pollId,
    tokenHash: null,
    displayName: "Ann",
    scores: { [emma]: 5, [dune]: 2 },
  });
  assert("token" in ann && ann.token);
  const annHash = hashToken(ann.token);
  const ben = await polls.submitBallot({
    pollId,
    tokenHash: null,
    displayName: "Ben",
    scores: { [emma]: 4, [beloved]: 3, [randomUUID()]: 5 },
  });
  assert("token" in ben && ben.token);
  const benHash = hashToken(ben.token);

  // Re-voting with a token updates the same participant instead of adding one.
  const again = await polls.submitBallot({
    pollId,
    tokenHash: annHash,
    displayName: "Annie",
    scores: { [emma]: 5, [dune]: 1 },
  });
  assert("token" in again && again.token === null);
  const midView = await polls.getPollView(pollId, annHash);
  assert.equal(midView?.participants.length, 3);
  assert.equal(midView?.viewer?.displayName, "Annie");
  assert.equal(midView?.results, null, "results stay hidden while open");

  // Version changes when someone votes, so open pages know to refresh.
  const versionBefore = await polls.getPollVersion(pollId);
  await polls.submitBallot({
    pollId,
    tokenHash: annHash,
    displayName: "Annie",
    scores: { [emma]: 5, [dune]: 1 },
  });
  assert.notEqual(await polls.getPollVersion(pollId), versionBefore);

  // Only the organizer can mint a resume key; a new key replaces the old one,
  // and a resume key works as an organizer credential.
  assert.equal(await polls.rotateOrganizerResumeKey(pollId, annHash), null);
  const firstKey = await polls.rotateOrganizerResumeKey(pollId, organizerHash);
  assert(firstKey);
  assert(await polls.pollHasResumeKey(pollId, hashToken(firstKey)));
  const resumeKey = await polls.rotateOrganizerResumeKey(pollId, organizerHash);
  assert(resumeKey);
  assert.equal(
    await polls.pollHasResumeKey(pollId, hashToken(firstKey)),
    false,
  );
  assert.equal(
    await polls.pollHasResumeKey(pollId, organizerHash),
    false,
    "cookie tokens are not resume keys",
  );
  assert.equal(
    (await polls.getPollView(pollId, hashToken(resumeKey)))?.viewer?.role,
    "organizer",
  );

  assert((await polls.closePoll(pollId, annHash)).error);
  assert((await polls.closePoll(pollId, null)).error);
  assert.equal(
    (await polls.claimPoll(earlyVoterUser, pollId, annHash)).status,
    "error",
  );
  assert.deepEqual(await polls.closePoll(pollId, hashToken(resumeKey)), {});

  const closed = await polls.getPollView(pollId, benHash);
  assert.equal(closed?.status, "closed");
  assert.equal(closed?.winnerOptionId, emma);
  assert.deepEqual(
    closed?.results?.map((row) => [row.optionId, row.total]),
    [
      [emma, 9],
      [beloved, 3],
      [dune, 1],
    ],
  );
  assert(
    "error" in
      (await polls.submitBallot({
        pollId,
        tokenHash: benHash,
        displayName: "Ben",
        scores: { [dune]: 5 },
      })),
  );

  // A voter who signs in before the organizer waits, then joins automatically.
  assert.deepEqual(await polls.claimPoll(earlyVoterUser, pollId, annHash), {
    status: "waiting",
  });
  assert.equal(
    (await polls.claimPoll(lateVoterUser, pollId, annHash)).status,
    "error",
    "a ballot can't be claimed by a second account",
  );
  const organizerClaim = await polls.claimPoll(
    organizerUser,
    pollId,
    organizerHash,
  );
  assert.equal(organizerClaim.status, "joined");
  assert(organizerClaim.status === "joined");
  clubId = organizerClaim.clubId;
  const [club] = await query(
    `SELECT owner_id, name FROM book_clubs WHERE id = $1::uuid`,
    [clubId],
  );
  assert.equal(club.owner_id, organizerUser);
  const members = async () =>
    (
      await query(
        `SELECT user_id FROM book_club_members WHERE club_id = $1::uuid ORDER BY user_id`,
        [clubId],
      )
    ).map((row) => row.user_id);
  assert.deepEqual(await members(), [earlyVoterUser]);

  // Later voters join directly; repeating any claim is harmless.
  assert.deepEqual(await polls.claimPoll(lateVoterUser, pollId, benHash), {
    status: "joined",
    clubId,
  });
  assert.deepEqual(await polls.claimPoll(lateVoterUser, pollId, benHash), {
    status: "joined",
    clubId,
  });
  assert.deepEqual(
    await polls.claimPoll(organizerUser, pollId, organizerHash),
    {
      status: "joined",
      clubId,
    },
  );
  assert.deepEqual(await members(), [earlyVoterUser, lateVoterUser].sort());

  const book = await polls.getWinningBookForClub(clubId);
  assert.equal(book?.title, "Emma");

  // Leaving sticks: other claims don't re-add a member who left, and the
  // leaver can't rejoin by claiming the ballot again.
  assert.equal(await clubs.leaveBookClub(earlyVoterUser, clubId), true);
  assert.equal(
    (await polls.claimPoll(lateVoterUser, pollId, benHash)).status,
    "joined",
  );
  assert.equal(
    (await polls.claimPoll(organizerUser, pollId, organizerHash)).status,
    "joined",
  );
  assert.deepEqual(await members(), [lateVoterUser]);
  const rejoin = await polls.claimPoll(earlyVoterUser, pollId, annHash);
  assert.equal(rejoin.status, "error");
  assert.deepEqual(await members(), [lateVoterUser]);

  // A deleted club stays deleted instead of reopening the poll.
  assert.equal(await clubs.deleteBookClub(organizerUser, clubId), true);
  clubId = undefined;
  const afterDelete = await polls.getPollView(pollId, organizerHash);
  assert.equal(afterDelete?.clubDeleted, true);
  assert.equal(
    (await polls.claimPoll(organizerUser, pollId, organizerHash)).status,
    "error",
  );
  assert.equal(
    (await polls.claimPoll(lateVoterUser, pollId, benHash)).status,
    "error",
  );
  const [{ count: clubCount }] = await query(
    `SELECT count(*)::int AS count FROM book_clubs WHERE owner_id = $1::uuid`,
    [organizerUser],
  );
  assert.equal(clubCount, 0);

  // An organizer who first linked a voter ballot can still start the club;
  // the link moves to the organizer ballot.
  const second = await polls.createPoll({
    title: "Second poll",
    organizerName: "Olive",
    options: [
      { title: "A", author: null, openLibraryKey: null, coverId: null },
      { title: "B", author: null, openLibraryKey: null, coverId: null },
    ],
  });
  secondPollId = second.pollId;
  const secondOrganizerHash = hashToken(second.token);
  const secondView = await polls.getPollView(secondPollId, null);
  assert(secondView);
  const [optionA] = secondView.options.map((option) => option.id);
  const olivesVote = await polls.submitBallot({
    pollId: secondPollId,
    tokenHash: null,
    displayName: "Olive (phone)",
    scores: { [optionA]: 4 },
  });
  assert("token" in olivesVote && olivesVote.token);
  const olivesVoteHash = hashToken(olivesVote.token);
  assert.deepEqual(
    await polls.closePoll(secondPollId, secondOrganizerHash),
    {},
  );
  assert.deepEqual(
    await polls.claimPoll(organizerUser, secondPollId, olivesVoteHash),
    { status: "waiting" },
  );
  const secondClaim = await polls.claimPoll(
    organizerUser,
    secondPollId,
    secondOrganizerHash,
  );
  assert(secondClaim.status === "joined");
  secondClubId = secondClaim.clubId;
  const organizerView = await polls.getPollView(
    secondPollId,
    secondOrganizerHash,
  );
  assert.equal(organizerView?.viewer?.linked, true);
  assert.equal(
    (await polls.getPollView(secondPollId, olivesVoteHash))?.viewer?.linked,
    false,
  );
  const [secondClub] = await query(
    `SELECT owner_id, name FROM book_clubs WHERE id = $1::uuid`,
    [secondClubId],
  );
  assert.equal(secondClub.owner_id, organizerUser);
  assert.equal(secondClub.name, "Second poll");

  console.log(
    "Passed: poll creation, ballots and re-votes, version changes, resume keys, organizer-only close, tally and winner, hidden results, claim before/after organizer, idempotent claims, winning book, leaving sticks, deleted clubs stay deleted, organizer claim after linking a voter ballot.",
  );
} finally {
  try {
    for (const id of [pollId, secondPollId])
      if (id) await query(`DELETE FROM polls WHERE id = $1::uuid`, [id]);
    if (secondClubId)
      await query(`DELETE FROM book_clubs WHERE id = $1::uuid`, [secondClubId]);
    if (clubId)
      await query(`DELETE FROM book_clubs WHERE id = $1::uuid`, [clubId]);
    for (const id of userIds)
      await query(`DELETE FROM neon_auth."user" WHERE id = $1::uuid`, [id]);
  } finally {
    await pool.end();
  }
}
