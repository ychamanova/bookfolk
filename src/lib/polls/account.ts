import "server-only";

import { getActionSession, getSession } from "@/lib/auth/server";
import { isEmailVerified } from "@/lib/book-clubs";
import { MAX_DISPLAY_NAME_LENGTH } from "@/lib/polls/constants";

export type PollAccount = { id: string; name: string };

// Signed-in, verified users take part in polls as themselves: their account
// name is used instead of a typed one and their ballot is tied to the account.
async function toPollAccount(
  user: { id: string; name?: string | null; email: string } | undefined,
): Promise<PollAccount | null> {
  if (!user || !(await isEmailVerified(user.id))) return null;
  const name = user.name?.trim() || user.email.split("@")[0] || "Reader";
  return { id: user.id, name: name.slice(0, MAX_DISPLAY_NAME_LENGTH) };
}

export async function getPollAccount() {
  const { data: session } = await getSession();
  return toPollAccount(session?.user);
}

export async function getActionPollAccount() {
  const { data: session } = await getActionSession();
  return toPollAccount(session?.user);
}
