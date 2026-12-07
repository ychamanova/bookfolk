"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Field, FormError } from "@/components/ui/field";
import { authClient } from "@/lib/auth/client";

type AuthResult = { error?: { message?: string } | null };

export function VerifyEmailForm({
  email,
  next,
}: {
  email: string;
  next: string;
}) {
  const router = useRouter();
  const [sent, setSent] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  // Runs an auth request and reports whether it succeeded. Failures are shown
  // using the service's message when it gives one.
  async function attempt(request: () => Promise<AuthResult>, failure: string) {
    setPending(true);
    setError("");
    try {
      const result = await request();
      if (result.error) setError(result.error.message ?? failure);
      return !result.error;
    } catch {
      setError(failure);
      return false;
    } finally {
      setPending(false);
    }
  }

  async function sendCode() {
    setMessage("");
    const ok = await attempt(
      () =>
        authClient.emailOtp.sendVerificationOtp({
          email,
          type: "email-verification",
        }),
      "Could not send the code. Please try again.",
    );
    if (!ok) return;
    setSent(true);
    setMessage(`A verification code was sent to ${email}.`);
  }

  async function verify(formData: FormData) {
    const otp = String(formData.get("code") ?? "").trim();
    const ok = await attempt(
      () => authClient.emailOtp.verifyEmail({ email, otp }),
      "Could not verify the code. Please try again.",
    );
    if (!ok) return;
    setMessage("Email verified. Taking you to bookfolk…");
    router.replace(next);
    router.refresh();
  }

  return (
    <Card size="compact" className="space-y-4">
      <h2 className="font-semibold">Verify your email to continue</h2>
      <p className="text-sm text-muted-foreground">
        Confirm that {email} belongs to you before using bookfolk.
      </p>
      <Button
        type="button"
        variant="outline"
        onClick={sendCode}
        disabled={pending}
      >
        {pending
          ? "Please wait…"
          : sent
            ? "Resend code"
            : "Send verification code"}
      </Button>
      {sent && (
        <form action={verify} className="space-y-3">
          <Field
            label="Verification code"
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            required
          />
          <Button type="submit" disabled={pending}>
            Verify email
          </Button>
        </form>
      )}
      {message && (
        <p role="status" className="text-sm text-muted-foreground">
          {message}
        </p>
      )}
      <FormError>{error}</FormError>
    </Card>
  );
}
