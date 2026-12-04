import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageContainer } from "@/components/ui/page-container";
import { signOut } from "@/lib/auth/actions";
import { requireUser } from "@/lib/auth/session";

export default async function AccountPage() {
  const user = await requireUser();

  return (
    <PageContainer align="center" width="md">
      <Card>
        <h1 className="text-2xl font-semibold tracking-tight">Account</h1>
        <p className="mt-2 text-muted-foreground">
          Welcome, <span className="font-bold">{user.name || user.email}</span>
        </p>
        <p className="mt-6">
          <span className="font-medium">Email: </span>
          {user.email}
        </p>
        <form action={signOut} className="mt-6">
          <Button type="submit" variant="outline">
            Log out
          </Button>
        </form>
      </Card>
    </PageContainer>
  );
}
