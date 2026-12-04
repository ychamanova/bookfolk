import { notFound } from "next/navigation";
import { ClubMenu } from "@/components/book-clubs/club-menu";
import { JoinedNotice } from "@/components/book-clubs/joined-notice";
import { PageContainer } from "@/components/ui/page-container";
import { requireUser } from "@/lib/auth/session";
import { getBookClubForUser } from "@/lib/book-clubs";
import { isUuid } from "@/lib/uuid";

export default async function BookClubPage({
  params,
  searchParams,
}: {
  params: Promise<{ clubId: string }>;
  searchParams: Promise<{ joined?: string }>;
}) {
  const user = await requireUser();
  const { clubId } = await params;
  if (!isUuid(clubId)) notFound();

  const club = await getBookClubForUser(user.id, clubId);
  if (!club) notFound();
  const { joined } = await searchParams;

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
    </PageContainer>
  );
}
