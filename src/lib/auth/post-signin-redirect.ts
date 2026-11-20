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
