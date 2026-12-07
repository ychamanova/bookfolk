import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { continueToClubAction } from "@/app/(public)/plan/actions";
import { AutoRefresh } from "@/components/polls/auto-refresh";
import { BallotForm } from "@/components/polls/ballot-form";
import { BookCover } from "@/components/polls/book-cover";
import { ClearParamNotice } from "@/components/polls/clear-param-notice";
import { ClosePollButton } from "@/components/polls/close-poll-button";
import { DeletePollButton } from "@/components/polls/delete-poll-button";
import { JoinClubForm } from "@/components/polls/join-club-form";
import { OrganizerLink } from "@/components/polls/organizer-link";
import { ShareLink } from "@/components/polls/share-link";
import { Button, buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { LocalTime } from "@/components/ui/local-time";
import { PageContainer } from "@/components/ui/page-container";
import { getPollAccount, type PollAccount } from "@/lib/polls/account";
import { getPollVersion, getPollView, type PollView } from "@/lib/polls/data";
import { MAX_SCORE } from "@/lib/polls/tally";
import { getParticipantTokenHash } from "@/lib/polls/token";
import { cn } from "@/lib/utils";
import { isUuid } from "@/lib/uuid";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Vote on our next book · bookfolk",
  // Poll links are shared privately; keep them out of search results.
  robots: { index: false, follow: false },
};

export default async function PollPage({
  params,
  searchParams,
}: {
  params: Promise<{ pollId: string }>;
  searchParams: Promise<{ linked?: string }>;
}) {
  const { pollId } = await params;
  if (!isUuid(pollId)) notFound();

  // The version is read before the view: if anything changes in between, the
  // next status check sees a newer version and refreshes again.
  const [tokenHash, account, version] = await Promise.all([
    getParticipantTokenHash(pollId),
    getPollAccount(),
    getPollVersion(pollId),
  ]);
  const poll = version
    ? await getPollView(pollId, tokenHash, account?.id ?? null)
    : null;
  if (!poll || !version) notFound();

  const { linked } = await searchParams;
  const isOrganizer = poll.viewer?.role === "organizer";

  return (
    <PageContainer width="md">
      <div className="flex flex-col gap-6">
        <header>
          <p className="text-sm text-muted-foreground">
            {poll.status === "open" ? "Voting open" : "Voting closed"} ·
            organized by {poll.organizerName}
          </p>
          <h1 className="mt-1 wrap-break-word text-3xl font-semibold tracking-tight">
            {poll.title}
          </h1>
        </header>

        {linked === "1" && (
          <ClearParamNotice param="linked">
            You’re signed in. You’ll be added to the club as soon as{" "}
            {poll.organizerName} starts it.
          </ClearParamNotice>
        )}

        {poll.status === "open" ? (
          <OpenPoll
            poll={poll}
            isOrganizer={isOrganizer}
            version={version}
            accountName={account?.name}
          />
        ) : (
          <ClosedPoll poll={poll} isOrganizer={isOrganizer} account={account} />
        )}
      </div>
    </PageContainer>
  );
}

function OpenPoll({
  poll,
  isOrganizer,
  version,
  accountName,
}: {
  poll: PollView;
  isOrganizer: boolean;
  version: string;
  accountName?: string;
}) {
  const voted = poll.participants.filter((person) => person.voted);
  const waiting = poll.participants.length - voted.length;
  const viewer = poll.viewer;

  return (
    <>
      <AutoRefresh pollId={poll.id} version={version} />
      {viewer && (
        <Card size="compact">
          <ShareLink
            path={`/plan/${poll.id}`}
            label="Share this link with your book club"
            shareText={`Help pick our next book: ${poll.title}`}
          />
        </Card>
      )}

      <Card size="compact">
        <h2 className="text-lg font-semibold">
          {viewer?.voted ? "Your scores" : "Score each book"}
        </h2>
        <p className="mt-1 mb-4 text-sm text-muted-foreground">
          Give every book 0–{MAX_SCORE} stars. The book with the most stars in
          total wins. Others’ scores stay hidden until voting closes.
        </p>
        <BallotForm
          pollId={poll.id}
          options={poll.options}
          defaultName={viewer?.displayName ?? ""}
          defaultScores={viewer?.scores ?? {}}
          hasVoted={viewer?.voted ?? false}
          accountName={accountName}
          times={poll.times}
          defaultTimes={viewer?.times ?? []}
        />
      </Card>

      <Card size="compact">
        <h2 className="text-lg font-semibold">
          {voted.length} {voted.length === 1 ? "vote" : "votes"} so far
        </h2>
        {poll.participants.length > 0 && (
          <ul className="mt-3 flex flex-wrap gap-2">
            {poll.participants.map((person) => (
              <li
                key={person.id}
                className="rounded-full border border-border bg-background/60 px-3 py-1 text-sm"
              >
                {person.displayName}
                {person.role === "organizer" && (
                  <span className="text-muted-foreground"> · organizer</span>
                )}
                <span className="ml-1.5 text-muted-foreground">
                  {person.voted ? "✓ voted" : "…"}
                </span>
              </li>
            ))}
          </ul>
        )}
        {isOrganizer ? (
          <div className="mt-5 flex flex-col gap-2">
            <ClosePollButton
              pollId={poll.id}
              votedCount={voted.length}
              waitingCount={waiting}
            />
            <p className="text-center text-xs text-muted-foreground">
              Close voting once everyone has voted.
            </p>
            <div className="text-center">
              <DeletePollButton pollId={poll.id} title={poll.title} />
            </div>
          </div>
        ) : (
          <p className="mt-4 text-sm text-muted-foreground">
            {poll.organizerName} will close voting once everyone is in. This
            page updates on its own.
          </p>
        )}
      </Card>

      {isOrganizer && (
        <Card size="compact">
          <OrganizerLink pollId={poll.id} />
        </Card>
      )}
    </>
  );
}

function ClosedPoll({
  poll,
  isOrganizer,
  account,
}: {
  poll: PollView;
  isOrganizer: boolean;
  account: PollAccount | null;
}) {
  const optionsById = new Map(
    poll.options.map((option) => [option.id, option]),
  );
  const winner = poll.winnerOptionId
    ? optionsById.get(poll.winnerOptionId)
    : undefined;
  const voterCount = poll.participants.filter((person) => person.voted).length;
  const viewer = poll.viewer;

  return (
    <>
      {winner && (
        <Card className="flex items-center gap-5">
          <BookCover coverId={winner.coverId} title={winner.title} size="lg" />
          <div className="min-w-0">
            <p className="text-sm font-medium text-muted-foreground">
              The winner is
            </p>
            <p className="mt-1 text-2xl font-semibold leading-tight">
              {winner.title}
            </p>
            {winner.author && (
              <p className="mt-1 text-muted-foreground">{winner.author}</p>
            )}
          </div>
        </Card>
      )}

      <Card size="compact">
        <h2 className="text-lg font-semibold">Results</h2>
        <p className="mt-1 text-sm text-muted-foreground">
          {voterCount} {voterCount === 1 ? "person" : "people"} voted.
        </p>
        <ol className="mt-4 flex flex-col gap-3">
          {(poll.results ?? []).map((row, index) => {
            const option = optionsById.get(row.optionId);
            if (!option) return null;
            const max = voterCount * MAX_SCORE || 1;
            return (
              <li key={row.optionId} className="flex items-center gap-3">
                <span className="w-5 text-right text-sm text-muted-foreground">
                  {index + 1}
                </span>
                <BookCover coverId={option.coverId} title={option.title} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-baseline justify-between gap-3">
                    <span className="truncate font-medium">{option.title}</span>
                    <span className="shrink-0 text-sm tabular-nums text-muted-foreground">
                      {row.total} ★ · avg {row.average.toFixed(1)}
                    </span>
                  </div>
                  <div
                    aria-hidden
                    className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-muted"
                  >
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${(row.total / max) * 100}%` }}
                    />
                  </div>
                </div>
              </li>
            );
          })}
        </ol>
      </Card>

      {poll.times.length > 0 && (
        <Card size="compact">
          <h2 className="text-lg font-semibold">Meeting time</h2>
          <p className="mt-1 text-sm text-muted-foreground">
            {poll.winningTimeId
              ? "The time most people can make. It becomes the meeting time for the winning book."
              : "Nobody ticked a time, so the club will pick one later."}
          </p>
          <ul className="mt-4 flex flex-col divide-y divide-border">
            {poll.times.map((time) => (
              <li
                key={time.id}
                className={cn(
                  "flex items-center justify-between gap-3 py-2 text-sm",
                  time.id === poll.winningTimeId && "font-semibold",
                )}
              >
                <span className="flex items-center gap-2">
                  <LocalTime iso={time.startsAt} />
                  {time.id === poll.winningTimeId && (
                    <span className="text-[11px] font-medium tracking-[0.14em] text-muted-foreground uppercase">
                      Chosen
                    </span>
                  )}
                </span>
                <span className="text-muted-foreground">
                  {time.votes} can make it
                </span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Card size="compact" className="text-center">
        <NextStep
          poll={poll}
          viewer={viewer}
          isOrganizer={isOrganizer}
          account={account}
        />
      </Card>
      {isOrganizer && (
        <div className="text-center">
          <DeletePollButton pollId={poll.id} title={poll.title} />
        </div>
      )}
    </>
  );
}

function NextStep({
  poll,
  viewer,
  isOrganizer,
  account,
}: {
  poll: PollView;
  viewer: PollView["viewer"];
  isOrganizer: boolean;
  account: PollAccount | null;
}) {
  if (!viewer) {
    return (
      <>
        <p className="text-sm text-muted-foreground">
          Voting has closed for this poll.
        </p>
        <Link href="/plan" className={buttonVariants({ className: "mt-3" })}>
          Plan a poll for your own club
        </Link>
      </>
    );
  }
  if (poll.clubDeleted) {
    return (
      <p className="text-sm text-muted-foreground">
        The book club from this poll was deleted.
      </p>
    );
  }
  if (viewer.linked && poll.clubId) {
    return (
      <>
        <p className="font-medium">Your next book pick is ready in the club.</p>
        <Link
          href={`/book-clubs/${poll.clubId}`}
          className={buttonVariants({ className: "mt-3" })}
        >
          Open the club
        </Link>
      </>
    );
  }
  if (viewer.linked && !isOrganizer) {
    return (
      <p className="text-sm text-muted-foreground">
        You’re signed in. You’ll be added to the club as soon as{" "}
        {poll.organizerName} starts it.
      </p>
    );
  }
  const heading = isOrganizer
    ? "Turn this poll into your book club"
    : `Join ${poll.organizerName}’s book club`;
  // Already signed in: skip the sign-in step and do it in one click.
  if (account) {
    return (
      <>
        <p className="font-medium">{heading}</p>
        <p className="mt-1 text-sm text-muted-foreground">
          {isOrganizer
            ? `You’re signed in as ${account.name}. We’ll save the winning book and bring everyone who voted along.`
            : `You’re signed in as ${account.name}. Your vote will be saved with your account.`}
        </p>
        <JoinClubForm
          pollId={poll.id}
          label={isOrganizer ? "Start the club" : "Join the club"}
        />
      </>
    );
  }
  return (
    <form action={continueToClubAction} className="flex flex-col items-center">
      <input type="hidden" name="pollId" value={poll.id} />
      <p className="font-medium">{heading}</p>
      <p className="mt-1 text-sm text-muted-foreground">
        {isOrganizer
          ? "Sign in to save the winning book and bring everyone who voted along."
          : "Sign in to save your vote and get the club’s updates."}
      </p>
      <Button type="submit" size="lg" className="mt-4">
        {isOrganizer ? "Sign in to start the club" : "Sign in to join"}
      </Button>
    </form>
  );
}
