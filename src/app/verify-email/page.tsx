import { redirect } from "next/navigation";
import { VerifyEmailForm } from "@/components/auth/verify-email-form";
import { PageContainer } from "@/components/ui/page-container";
import { signOut } from "@/lib/auth/actions";
import { getReturnPollPath } from "@/lib/auth/post-signin-redirect";
import { requireUser } from "@/lib/auth/session";
import { isEmailVerified } from "@/lib/book-clubs";

export default async function VerifyEmailPage() {
  const user = await requireUser();
  const next = (await getReturnPollPath()) ?? "/book-clubs";
  if (await isEmailVerified(user.id)) redirect(next);

  return (
    <PageContainer align="center" width="sm" className="min-h-dvh">
      <div className="space-y-4">
        <VerifyEmailForm email={user.email} next={next} />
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
