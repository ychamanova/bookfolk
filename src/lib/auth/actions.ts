"use server";

import { redirect } from "next/navigation";
import { clearReturnPoll } from "@/lib/auth/post-signin-redirect";
import { auth } from "@/lib/auth/server";

export async function signOut() {
  await auth.signOut();
  // A pending "sign in to join" belongs to whoever started it, not to the
  // next account that signs in on this browser.
  await clearReturnPoll();
  redirect("/");
}
