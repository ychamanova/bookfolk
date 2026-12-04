import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthCard } from "@/components/auth/auth-card";
import { Field } from "@/components/ui/field";
import {
  getPostSignInPath,
  pathWithError,
} from "@/lib/auth/post-signin-redirect";
import { auth } from "@/lib/auth/server";

async function signUp(formData: FormData) {
  "use server";
  const { data, error } = await auth.signUp.email({
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  });
  if (error || !data?.user) redirect(pathWithError("/signup", error?.message));
  redirect(await getPostSignInPath(data.user.id));
}

export default async function SignUpPage({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;

  return (
    <AuthCard
      title="Create an account"
      description="Join bookfolk and find your next book club."
      action={signUp}
      error={error}
      submitLabel="Sign up"
      footer={
        <>
          Already have an account?{" "}
          <Link
            href="/signin"
            className="text-foreground underline underline-offset-4"
          >
            Sign in
          </Link>
        </>
      }
    >
      <Field
        label="Name"
        name="name"
        type="text"
        required
        autoComplete="name"
      />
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
        minLength={8}
        autoComplete="new-password"
      />
    </AuthCard>
  );
}
