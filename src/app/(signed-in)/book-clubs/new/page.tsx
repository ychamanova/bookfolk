import { NewClubForm } from "@/components/book-clubs/new-club-form";
import { AppPage } from "@/components/ui/app-page";
import { Card } from "@/components/ui/card";

export default function NewBookClubPage() {
  return (
    <AppPage
      eyebrow="Your clubs"
      title="Create a book club"
      description="Give your book club a name to get started."
    >
      <Card size="compact" className="max-w-md">
        <NewClubForm />
      </Card>
    </AppPage>
  );
}
