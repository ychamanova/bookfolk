import type { Metadata } from "next";
import { NewPollForm } from "@/components/polls/new-poll-form";
import { Card } from "@/components/ui/card";
import { PageContainer } from "@/components/ui/page-container";

export const metadata: Metadata = { title: "Plan your next read · bookfolk" };

export default function PlanPage() {
  return (
    <PageContainer width="md">
      <Card>
        <h1 className="text-2xl font-semibold tracking-tight">
          Plan your next read
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          List a few books, share the link, and let everyone score them. No
          account needed until the votes are in.
        </p>
        <NewPollForm />
      </Card>
    </PageContainer>
  );
}
