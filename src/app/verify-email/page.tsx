import { redirect } from "next/navigation";
import { VerifyEmailForm } from "@/components/auth/verify-email-form";
import { PageContainer } from "@/components/ui/page-container";
import { signOut } from "@/lib/auth/actions";
import { requireUser } from "@/lib/auth/session";
import { isEmailVerified } from "@/lib/book-clubs";

export default async function VerifyEmailPage() {
  const user = await requireUser();
  if (await isEmailVerified(user.id)) redirect("/book-clubs");

  return (
    <PageContainer align="center" width="sm" className="min-h-dvh">
      <div className="space-y-4">
        <VerifyEmailForm email={user.email} />
        <form action={signOut} className="text-center">
          <button
            type="submit"
            className="text-sm text-muted-foreground underline underline-offset-4"
          >
            Log out
          </button>
        </form>
      </div>
    </PageContainer>
  );
}
