import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { JoinClubForm } from "@/components/polls/join-club-form";
import { Card } from "@/components/ui/card";
import { PageContainer } from "@/components/ui/page-container";
import { getSession } from "@/lib/auth/server";
import { isEmailVerified } from "@/lib/book-clubs";
import { getPollView } from "@/lib/polls/data";
import { getParticipantTokenHash } from "@/lib/polls/token";
import { isUuid } from "@/lib/uuid";

export const dynamic = "force-dynamic";

export default async function JoinFromPollPage({
  params,
}: {
  params: Promise<{ pollId: string }>;
}) {
  const { pollId } = await params;
  if (!isUuid(pollId)) notFound();

  const { data: session } = await getSession();
  if (!session?.user) redirect("/signup?from=plan");
  if (!(await isEmailVerified(session.user.id))) redirect("/verify-email");

  const poll = await getPollView(pollId, await getParticipantTokenHash(pollId));
  if (!poll) notFound();
  if (poll.status !== "closed" || !poll.viewer || poll.clubDeleted) {
    redirect(`/plan/${pollId}`);
  }
  if (poll.viewer.linked && poll.clubId) redirect(`/book-clubs/${poll.clubId}`);

  const isOrganizer = poll.viewer.role === "organizer";
  return (
    <PageContainer align="center" width="sm">
      <Card>
        <h1 className="text-2xl font-semibold tracking-tight">
          {isOrganizer ? "Start your book club" : "Join the book club"}
        </h1>
        <p className="mt-2 text-sm text-muted-foreground">
          {isOrganizer
            ? `We’ll create a club for “${poll.title}” and add everyone who voted and signs in.`
            : `You voted as ${poll.viewer.displayName}. Join ${poll.organizerName}’s club as ${session.user.name}.`}
        </p>
        <JoinClubForm
          pollId={poll.id}
          label={isOrganizer ? "Create the book club" : "Join the club"}
        />
        <p className="mt-4 text-center text-sm">
          <Link
            href={`/plan/${poll.id}`}
            className="text-muted-foreground underline underline-offset-4"
          >
            Back to the results
          </Link>
        </p>
      </Card>
    </PageContainer>
  );
}
