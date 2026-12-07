import { NewClubForm } from "@/components/book-clubs/new-club-form";
import { Card } from "@/components/ui/card";
import { PageContainer } from "@/components/ui/page-container";

export default function NewBookClubPage() {
  return (
    <PageContainer align="center" width="sm">
      <Card>
        <h1 className="text-2xl font-semibold tracking-tight">
          Create a book club
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          Give your book club a name to get started.
        </p>
        <NewClubForm />
      </Card>
    </PageContainer>
  );
}
