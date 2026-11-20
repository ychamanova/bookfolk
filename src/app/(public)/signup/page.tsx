import Link from "next/link";
import { redirect } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { PageContainer } from "@/components/ui/page-container";
import {
  getPostSignInPath,
  getReturnPollPath,
} from "@/lib/auth/post-signin-redirect";
import { auth } from "@/lib/auth/server";

const fromPlanParam = (formData: FormData) =>
  formData.get("from") === "plan" ? "from=plan&" : "";

async function signUp(formData: FormData) {
  "use server";
  const name = String(formData.get("name") ?? "");
  const email = String(formData.get("email") ?? "");
  const password = String(formData.get("password") ?? "");

  const { data, error } = await auth.signUp.email({ name, email, password });
  if (error || !data?.user) {
    redirect(
      `/signup?${fromPlanParam(formData)}error=${encodeURIComponent(error?.message ?? "Something went wrong. Please try again.")}`,
    );
  }

  redirect(await getPostSignInPath(data.user.id, await getReturnPollPath()));
}

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; from?: string }>;
}) {
  const { error, from } = await searchParams;
  const fromPlan = from === "plan";

  return (
    <PageContainer align="center" width="sm">
      <Card>
        <h1 className="text-2xl font-semibold tracking-tight">
          Create an account
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {fromPlan
            ? "Create an account to save your vote and join the club."
            : "Join bookfolk and find your next book club."}
        </p>
        <form action={signUp} className="mt-6 flex flex-col gap-4">
          {fromPlan && <input type="hidden" name="from" value="plan" />}
          {error && (
            <p className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2 text-sm text-destructive">
              {error}
            </p>
          )}
          <div className="flex flex-col gap-1.5">
            <label htmlFor="name" className="text-sm font-medium">
              Name
            </label>
            <Input
              id="name"
              name="name"
              type="text"
              required
              autoComplete="name"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="email" className="text-sm font-medium">
              Email
            </label>
            <Input
              id="email"
              name="email"
              type="email"
              required
              autoComplete="email"
            />
          </div>
          <div className="flex flex-col gap-1.5">
            <label htmlFor="password" className="text-sm font-medium">
              Password
            </label>
            <Input
              id="password"
              name="password"
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
            />
          </div>
          <Button type="submit" className="mt-2 w-full">
            Sign up
          </Button>
        </form>
        <p className="mt-6 text-center text-sm text-muted-foreground">
          Already have an account?{" "}
          <Link
            href={fromPlan ? "/signin?from=plan" : "/signin"}
            className="text-foreground underline underline-offset-4"
          >
            Sign in
          </Link>
        </p>
      </Card>
    </PageContainer>
  );
}
