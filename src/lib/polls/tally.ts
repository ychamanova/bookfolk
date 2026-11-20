// Score voting: every voter rates every book 0–5 (unrated counts as 0) and the
// highest total wins. Ties go to the book with more top scores, then to the one
// the organizer listed first.

export const MAX_SCORE = 5;

export type TallyOption = { id: string; position: number };
export type Ballot = Record<string, number>; // optionId -> score

export type TallyRow = {
  optionId: string;
  total: number;
  average: number;
  topScores: number;
};

export function tallyScores(
  options: readonly TallyOption[],
  ballots: readonly Ballot[],
): TallyRow[] {
  const voters = ballots.length;
  return options
    .map((option) => {
      let total = 0;
      let topScores = 0;
      for (const ballot of ballots) {
        const raw = ballot[option.id] ?? 0;
        const score = Math.min(MAX_SCORE, Math.max(0, Math.trunc(raw)));
        total += score;
        if (score === MAX_SCORE) topScores += 1;
      }
      return {
        optionId: option.id,
        position: option.position,
        total,
        topScores,
        average: voters === 0 ? 0 : total / voters,
      };
    })
    .sort(
      (a, b) =>
        b.total - a.total ||
        b.topScores - a.topScores ||
        a.position - b.position,
    )
    .map(({ position: _position, ...row }) => row);
}
