import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthCard } from "@/components/auth/auth-card";
import { Field } from "@/components/ui/field";
import {
  getPostSignInPath,
  pathWithError,
} from "@/lib/auth/post-signin-redirect";
import { auth } from "@/lib/auth/server";

async function signIn(formData: FormData) {
  "use server";
  const { data, error } = await auth.signIn.email({
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  });
  if (error || !data?.user) redirect(pathWithError("/signin", error?.message));
  redirect(await getPostSignInPath(data.user.id));
}

export default async function SignInPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <AuthCard
      title="Sign in"
      description="Welcome back to bookfolk."
      action={signIn}
      error={error}
      submitLabel="Sign in"
      footer={
        <>
          Don&apos;t have an account?{" "}
          <Link
            href="/signup"
            className="text-foreground underline underline-offset-4"
          >
            Sign up
          </Link>
        </>
      }
    >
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
