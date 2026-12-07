import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageContainer } from "@/components/ui/page-container";
import { requireUser } from "@/lib/auth/session";
import { getBookClubsForUser } from "@/lib/book-clubs";

export default async function BookClubsPage() {
  const user = await requireUser();
  const clubs = await getBookClubsForUser(user.id);

  return (
    <PageContainer>
      <div className="flex items-center justify-between">
        <h1 className="text-3xl font-semibold tracking-tight">Your clubs</h1>
        <Link href="/book-clubs/new" className={buttonVariants()}>
          New book club
        </Link>
      </div>
      {clubs.length === 0 ? (
        <p className="mt-6 text-sm text-muted-foreground">
          You&apos;re not in any book clubs yet. Create one, or check your{" "}
          <Link
            href="/book-clubs/invited"
            className="underline underline-offset-4"
          >
            invitations
          </Link>
          .
        </p>
      ) : (
        <ul className="mt-6 flex flex-col gap-3">
          {clubs.map((club) => (
            <li key={club.id}>
              <Link
                href={`/book-clubs/${club.id}`}
                className="block rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <Card
                  size="compact"
                  className="transition-colors hover:bg-muted/50"
                >
                  <h2 className="truncate font-medium">{club.name}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    {club.role === "owner" ? "Owner" : "Member"}
                  </p>
                </Card>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </PageContainer>
  );
}
