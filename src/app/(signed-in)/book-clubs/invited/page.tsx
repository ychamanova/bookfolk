import { AcceptInvitationForm } from "@/components/book-clubs/accept-invitation-form";
import { Card } from "@/components/ui/card";
import { PageContainer } from "@/components/ui/page-container";
import { requireUser } from "@/lib/auth/session";
import { getInvitationsForUser } from "@/lib/book-clubs";

export default async function InvitedPage() {
  const user = await requireUser();
  const invitations = await getInvitationsForUser(user.id);

  return (
    <PageContainer>
      <h1 className="text-3xl font-semibold tracking-tight">Invited</h1>
      {invitations.length === 0 ? (
        <p className="mt-6 py-6 text-sm text-muted-foreground">
          No pending invitations. Invitations sent to {user.email} will appear
          here.
        </p>
      ) : (
        <ul className="mt-6 flex flex-col gap-3">
          {invitations.map((invitation) => (
            <li key={invitation.id}>
              <Card size="compact" className="space-y-4">
                <div>
                  <h2 className="font-medium">{invitation.clubName}</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Invited by {invitation.invitedByName}
                  </p>
                </div>
                <AcceptInvitationForm
                  invitationId={invitation.id}
                  clubName={invitation.clubName}
                />
              </Card>
            </li>
          ))}
        </ul>
      )}
    </PageContainer>
  );
}
