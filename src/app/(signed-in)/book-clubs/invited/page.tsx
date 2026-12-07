import { AcceptInvitationForm } from "@/components/book-clubs/accept-invitation-form";
import { AppPage } from "@/components/ui/app-page";
import { Card } from "@/components/ui/card";

import { requireUser } from "@/lib/auth/session";
import { getInvitationsForUser } from "@/lib/book-clubs";

export default async function InvitedPage() {
  const user = await requireUser();
  const invitations = await getInvitationsForUser(user.id);

  return (
    <AppPage
      eyebrow="Waiting for you"
      title="Invited"
      description="Book clubs that would like you to join them."
    >
      {invitations.length === 0 ? (
        <p className="text-sm text-muted-foreground">
          No pending invitations. Invitations sent to {user.email} will appear
          here.
        </p>
      ) : (
        <ul className="flex flex-col gap-3">
          {invitations.map((invitation) => (
            <li key={invitation.id}>
              <Card size="compact" className="space-y-4">
                <div>
                  <h2 className="font-serif text-lg">{invitation.clubName}</h2>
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
    </AppPage>
  );
}
