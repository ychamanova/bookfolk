import "server-only";

import { redirect } from "next/navigation";
import { getActionSession, getSession } from "@/lib/auth/server";
import { isEmailVerified } from "@/lib/book-clubs";

// For pages: returns the signed-in user or sends them to sign in.
export async function requireUser() {
  const { data: session } = await getSession();
  if (!session?.user) redirect("/signin");
  return session.user;
}

// For Server Actions, which can be invoked without rendering the gated layout.
// Reads the verified flag from the database, not the session, so it is current
// right after the user verifies.
export async function requireVerifiedActionUser() {
  const { data: session } = await getActionSession();
  if (!session?.user) redirect("/signin");
  if (!(await isEmailVerified(session.user.id))) redirect("/verify-email");
  return session.user;
}
