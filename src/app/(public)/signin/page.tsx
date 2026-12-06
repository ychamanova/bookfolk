import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthCard } from "@/components/auth/auth-card";
import { Field } from "@/components/ui/field";
import {
  fromPlanParam,
  pathWithError,
  resolvePostSignInPath,
} from "@/lib/auth/post-signin-redirect";
import { auth } from "@/lib/auth/server";

async function signIn(formData: FormData) {
  "use server";
  const { data, error } = await auth.signIn.email({
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  });
  if (error || !data?.user)
    redirect(pathWithError("/signin", error?.message, fromPlanParam(formData)));
  redirect(await resolvePostSignInPath(data.user.id));
}

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string; from?: string }>;
}) {
  const { error, from } = await searchParams;
  const fromPlan = from === "plan";

  return (
    <AuthCard
      title="Sign in"
      description={
        fromPlan
          ? "Sign in to save your vote and join the club."
          : "Welcome back to bookfolk."
      }
      action={signIn}
      error={error}
      submitLabel="Sign in"
      footer={
        <>
          Don&apos;t have an account?{" "}
          <Link
            href={fromPlan ? "/signup?from=plan" : "/signup"}
            className="text-foreground underline underline-offset-4"
          >
            Sign up
          </Link>
        </>
      }
    >
      {fromPlan && <input type="hidden" name="from" value="plan" />}
      <Field
        label="Email"
        name="email"
        type="email"
        required
        autoComplete="email"
      />
      <Field
        label="Password"
        name="password"
        type="password"
        required
        autoComplete="current-password"
      />
    </AuthCard>
  );
}
