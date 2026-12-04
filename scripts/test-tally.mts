import assert from "node:assert/strict";
import { tallyScores } from "../src/lib/polls/tally";

const options = [
  { id: "a", position: 0 },
  { id: "b", position: 1 },
  { id: "c", position: 2 },
];
const order = (ballots: Record<string, number>[]) =>
  tallyScores(options, ballots).map((row) => row.optionId);

// Highest total wins; unrated books count as 0.
assert.deepEqual(
  order([
    { a: 2, b: 5 },
    { a: 3, b: 4, c: 1 },
  ]),
  ["b", "a", "c"],
);
const [top] = tallyScores(options, [{ b: 5 }, { b: 4 }]);
assert.equal(top.total, 9);
assert.equal(top.average, 4.5);
assert.equal(top.topScores, 1);

// Equal totals: more 5-star scores wins.
assert.deepEqual(
  order([
    { a: 5, b: 3 },
    { a: 0, b: 2 },
  ]),
  ["a", "b", "c"],
);
assert.deepEqual(
  order([
    { a: 3, b: 5 },
    { a: 2, b: 0 },
  ]),
  ["b", "a", "c"],
);

// Full tie: the book listed first wins.
assert.deepEqual(order([{ a: 4, b: 4, c: 4 }]), ["a", "b", "c"]);
assert.deepEqual(
  tallyScores(
    [
      { id: "x", position: 1 },
      { id: "y", position: 0 },
    ],
    [{ x: 3, y: 3 }],
  ).map((row) => row.optionId),
  ["y", "x"],
);

// No ballots, and out-of-range scores are clamped.
assert.deepEqual(
  tallyScores(options, []).map(({ total, average }) => [total, average]),
  [
    [0, 0],
    [0, 0],
    [0, 0],
  ],
);
assert.equal(tallyScores(options, [{ a: 99, b: -4 }])[0].total, 5);

console.log(
  "Passed: score totals, averages, tie-breaks, empty polls, clamping.",
);
