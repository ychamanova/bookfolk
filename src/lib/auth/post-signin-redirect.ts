import { cookies } from "next/headers";
import {
  getPendingInvitationCount,
  hasBookClubs,
  isEmailVerified,
} from "@/lib/book-clubs";
import { RETURN_POLL_COOKIE } from "@/lib/polls/token";
import { isUuid } from "@/lib/uuid";

// A poll's "sign in to join" step stores the poll id (never a URL) so the
// user comes back to it after signing in or verifying their email.
export async function getReturnPollPath() {
  const pollId = (await cookies()).get(RETURN_POLL_COOKIE)?.value;
  return pollId && isUuid(pollId) ? `/plan/${pollId}/join` : null;
}

// Server Actions and Route Handlers only (cookies can't be set while rendering).
export async function clearReturnPoll() {
  (await cookies()).delete({ name: RETURN_POLL_COOKIE, path: "/" });
}

// For sign-in and sign-up actions: picks the next page and uses up the
// return-to-poll cookie, keeping it only across the email verification step,
// so it can't redirect a later sign-in (or another account on this browser).
export async function resolvePostSignInPath(userId: string) {
  const path = await getPostSignInPath(userId, await getReturnPollPath());
  if (path !== "/verify-email") await clearReturnPoll();
  return path;
}

// Keeps the "you came from a poll" context across sign-in/sign-up errors.
export const fromPlanParam = (formData: FormData) =>
  formData.get("from") === "plan" ? "from=plan&" : "";

// returnPath comes from getReturnPollPath(); callers read it so this stays
// usable outside a request.
export async function getPostSignInPath(
  userId: string,
  returnPath: string | null = null,
) {
  if (!(await isEmailVerified(userId))) return "/verify-email";
  if (returnPath) return returnPath;
  if ((await getPendingInvitationCount(userId)) > 0) {
    return "/book-clubs/invited";
  }
  return (await hasBookClubs(userId)) ? "/book-clubs" : "/book-clubs/new";
}

// Sends an auth form back to its page with the error to display.
export function pathWithError(
  path: string,
  message = "Something went wrong. Please try again.",
  query = "",
) {
  return `${path}?${query}error=${encodeURIComponent(message)}`;
}
