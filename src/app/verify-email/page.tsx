import { redirect } from "next/navigation";
import { VerifyEmailForm } from "@/components/auth/verify-email-form";
import { PageContainer } from "@/components/ui/page-container";
import { signOut } from "@/lib/auth/actions";
import { getReturnPollPath } from "@/lib/auth/post-signin-redirect";
import { getSession } from "@/lib/auth/server";
import { isEmailVerified } from "@/lib/book-clubs";

export const dynamic = "force-dynamic";

export default async function VerifyEmailPage() {
  const { data: session } = await getSession();
  if (!session?.user) redirect("/signin");
  const next = (await getReturnPollPath()) ?? "/book-clubs";
  if (await isEmailVerified(session.user.id)) redirect(next);

  return (
    <PageContainer align="center" width="sm" className="min-h-dvh">
      <div className="space-y-4">
        <VerifyEmailForm email={session.user.email} next={next} />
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
