import {
  getPendingInvitationCount,
  hasBookClubs,
  isEmailVerified,
} from "@/lib/book-clubs";

export async function getPostSignInPath(userId: string) {
  if (!(await isEmailVerified(userId))) return "/verify-email";
  if ((await getPendingInvitationCount(userId)) > 0) {
    return "/book-clubs/invited";
  }
  return (await hasBookClubs(userId)) ? "/book-clubs" : "/book-clubs/new";
}

// Sends an auth form back to its page with the error to display.
export function pathWithError(
  path: string,
  message = "Something went wrong. Please try again.",
) {
  return `${path}?error=${encodeURIComponent(message)}`;
}
