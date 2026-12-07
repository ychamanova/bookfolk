import { redirect } from "next/navigation";
import { AppSidebar } from "@/components/nav/app-sidebar";
import { requireUser } from "@/lib/auth/session";
import {
  getBookClubsForUser,
  getPendingInvitationCount,
  isEmailVerified,
} from "@/lib/book-clubs";

export default async function SignedInLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const user = await requireUser();
  // Read the flag from the database, not the cached session, so it is current
  // right after the user verifies.
  if (!(await isEmailVerified(user.id))) redirect("/verify-email");

  const [clubs, invitationCount] = await Promise.all([
    getBookClubsForUser(user.id),
    getPendingInvitationCount(user.id),
  ]);

  return (
    <div className="flex min-h-dvh flex-1 flex-col md:flex-row">
      <a
        href="#page-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-[100] focus:rounded-lg focus:bg-background focus:p-3 focus:ring-2 focus:ring-ring"
      >
        Skip to content
      </a>
      <AppSidebar
        user={{ name: user.name, email: user.email }}
        clubs={clubs.map(({ id, name }) => ({ id, name }))}
        invitationCount={invitationCount}
      />
      <div
        id="page-content"
        tabIndex={-1}
        className="flex min-w-0 flex-1 flex-col outline-none"
      >
        {children}
      </div>
    </div>
  );
}
