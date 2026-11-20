import { notFound, redirect } from "next/navigation";
import { ClubMenu } from "@/components/book-clubs/club-menu";
import { JoinedNotice } from "@/components/book-clubs/joined-notice";
import { BookCover } from "@/components/polls/book-cover";
import { Card } from "@/components/ui/card";
import { PageContainer } from "@/components/ui/page-container";
import { getSession } from "@/lib/auth/server";
import { getBookClubForUser } from "@/lib/book-clubs";
import { getWinningBookForClub } from "@/lib/polls/data";
import { isUuid } from "@/lib/uuid";

export const dynamic = "force-dynamic";

export default async function BookClubPage({
  params,
  searchParams,
}: {
  params: Promise<{ clubId: string }>;
  searchParams: Promise<{ joined?: string }>;
}) {
  const { data: session } = await getSession();

  if (!session?.user) {
    redirect("/signin");
  }

  const { clubId } = await params;
  if (!isUuid(clubId)) notFound();

  const { joined } = await searchParams;
  // The book lookup doesn't depend on access, so run both together and use
  // the book only if the access check passes.
  const [club, book] = await Promise.all([
    getBookClubForUser(session.user.id, clubId),
    getWinningBookForClub(clubId),
  ]);
  // A deleted club, or one the user left or was removed from, sends them back
  // to their list rather than to a 404.
  if (!club) redirect("/book-clubs");

  return (
    <PageContainer>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h1 className="wrap-break-word text-3xl font-semibold tracking-tight">
            {club.name}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {club.role === "owner" ? "Owner" : "Member"}
          </p>
        </div>
        <ClubMenu clubId={club.id} clubName={club.name} role={club.role} />
      </div>
      {joined === "1" && <JoinedNotice />}
      {book && (
        <Card size="compact" className="mt-6 flex items-center gap-4">
          <BookCover coverId={book.coverId} title={book.title} size="md" />
          <div className="min-w-0">
            <p className="text-sm text-muted-foreground">Now reading</p>
            <p className="font-semibold leading-snug">{book.title}</p>
            {book.author && (
              <p className="text-sm text-muted-foreground">{book.author}</p>
            )}
          </div>
        </Card>
      )}
    </PageContainer>
  );
}
