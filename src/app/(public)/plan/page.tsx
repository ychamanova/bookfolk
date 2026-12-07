import type { Metadata } from "next";
import { NewPollForm } from "@/components/polls/new-poll-form";
import { Card } from "@/components/ui/card";
import { PageContainer } from "@/components/ui/page-container";
import { getOwnedBookClub } from "@/lib/book-clubs";
import { getPollAccount } from "@/lib/polls/account";

export const metadata: Metadata = { title: "Plan your next read · bookfolk" };

export default async function PlanPage({
  searchParams,
}: {
  searchParams: Promise<{ club?: string }>;
}) {
  const [account, { club: clubId }] = await Promise.all([
    getPollAccount(),
    searchParams,
  ]);
  // ?club=<id> plans the next read for a club the signed-in user owns.
  const club =
    account && clubId ? await getOwnedBookClub(account.id, clubId) : null;

  return (
    <PageContainer width="md">
      <Card>
        <h1 className="text-2xl font-semibold tracking-tight">
          Plan your next read
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {club
            ? `List a few books and share the link with ${club.name}. The winner becomes the club’s next read.`
            : "List a few books, share the link, and let everyone score them. No account needed until the votes are in."}
        </p>
        <NewPollForm clubId={club?.id} accountName={account?.name} />
      </Card>
    </PageContainer>
  );
}
