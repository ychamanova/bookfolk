import { AppPage } from "@/components/ui/app-page";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { signOut } from "@/lib/auth/actions";
import { requireUser } from "@/lib/auth/session";

export default async function AccountPage() {
  const user = await requireUser();

  return (
    <AppPage
      eyebrow="Your account"
      title="Account"
      description={`Welcome, ${user.name || user.email}.`}
    >
      <Card size="compact" className="max-w-md">
        <dl className="space-y-1">
          <dt className="text-xs text-muted-foreground">Email</dt>
          <dd className="font-medium">{user.email}</dd>
        </dl>
        <form action={signOut} className="mt-6">
          <Button type="submit" variant="outline">
            Log out
          </Button>
        </form>
      </Card>
    </AppPage>
  );
}
