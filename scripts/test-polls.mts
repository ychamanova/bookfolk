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

const suffix = randomUUID();
const organizerUser = randomUUID();
const earlyVoterUser = randomUUID();
const lateVoterUser = randomUUID();
const userIds = [organizerUser, earlyVoterUser, lateVoterUser];
let pollId: string | undefined;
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

  assert((await polls.closePoll(pollId, annHash)).error);
  assert((await polls.closePoll(pollId, null)).error);
  assert.equal(
    (await polls.claimPoll(earlyVoterUser, pollId, annHash)).status,
    "error",
  );
  assert.deepEqual(await polls.closePoll(pollId, organizerHash), {});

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

  console.log(
    "Passed: poll creation, ballots and re-votes, organizer-only close, tally and winner, hidden results, claim before/after organizer, idempotent claims, winning book lookup.",
  );
} finally {
  try {
    if (pollId) await query(`DELETE FROM polls WHERE id = $1::uuid`, [pollId]);
    if (clubId)
      await query(`DELETE FROM book_clubs WHERE id = $1::uuid`, [clubId]);
    for (const id of userIds)
      await query(`DELETE FROM neon_auth."user" WHERE id = $1::uuid`, [id]);
  } finally {
    await pool.end();
  }
}
