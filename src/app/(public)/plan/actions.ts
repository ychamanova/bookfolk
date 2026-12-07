"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { clearReturnPoll } from "@/lib/auth/post-signin-redirect";
import { getActionSession } from "@/lib/auth/server";
import { requireVerifiedActionUser } from "@/lib/auth/session";
import { getOwnedBookClub } from "@/lib/book-clubs";
import { normalizeBook } from "@/lib/books";
import { collapseWhitespace, logActionFailure } from "@/lib/form";
import { getActionPollAccount } from "@/lib/polls/account";
import {
  DEFAULT_POLL_TITLE,
  MAX_DISPLAY_NAME_LENGTH,
  MAX_POLL_OPTIONS,
  MAX_POLL_TIMES,
  MAX_POLL_TITLE_LENGTH,
  MIN_POLL_OPTIONS,
} from "@/lib/polls/constants";
import {
  claimPoll,
  closePoll,
  createPoll,
  deletePoll,
  type NewPollOption,
  rotateOrganizerResumeKey,
  submitBallot,
} from "@/lib/polls/data";
import { MAX_SCORE } from "@/lib/polls/tally";
import {
  getParticipantTokenHash,
  RETURN_POLL_COOKIE,
  returnPollCookieOptions,
  setParticipantCookie,
} from "@/lib/polls/token";
import { isUuid } from "@/lib/uuid";

export type PollActionState = { error?: string; success?: boolean };

const clean = (value: FormDataEntryValue | null) =>
  collapseWhitespace(String(value ?? ""));

const logFailure = (what: string, error: unknown) =>
  logActionFailure("polls", what, error);

function parseDisplayName(formData: FormData) {
  const name = clean(formData.get("name"));
  if (!name) return { error: "Enter your name." };
  if (name.length > MAX_DISPLAY_NAME_LENGTH) {
    return {
      error: `Names can be up to ${MAX_DISPLAY_NAME_LENGTH} characters.`,
    };
  }
  return { name };
}

// The client sends the book list as JSON; every field is re-validated here.
function parseBooks(raw: string): NewPollOption[] | string {
  let input: unknown;
  try {
    input = JSON.parse(raw);
  } catch {
    return "Add at least two books.";
  }
  if (!Array.isArray(input)) return "Add at least two books.";

  const books: NewPollOption[] = [];
  const seen = new Set<string>();
  for (const item of input) {
    if (typeof item !== "object" || item === null) continue;
    const book = normalizeBook(item as Record<string, unknown>);
    if (!book) continue;
    if ("error" in book) return book.error;
    const lower = book.title.toLowerCase();
    if (seen.has(lower)) return `“${book.title}” is on the list twice.`;
    seen.add(lower);
    books.push(book);
  }
  if (books.length < MIN_POLL_OPTIONS) return "Add at least two books.";
  if (books.length > MAX_POLL_OPTIONS) {
    return `Polls can have up to ${MAX_POLL_OPTIONS} books.`;
  }
  return books;
}

// Suggested meeting times arrive as ISO strings; keep future ones, deduped.
function parseTimes(formData: FormData): string[] | string {
  const times = new Set<string>();
  for (const value of formData.getAll("time")) {
    const date = new Date(String(value));
    if (Number.isNaN(date.getTime())) continue;
    if (date.getTime() < Date.now())
      return "Suggested times must be in the future.";
    times.add(date.toISOString());
  }
  if (times.size > MAX_POLL_TIMES) {
    return `Suggest up to ${MAX_POLL_TIMES} times.`;
  }
  return [...times];
}

export async function createPollAction(
  _previous: PollActionState,
  formData: FormData,
): Promise<PollActionState> {
  const title = clean(formData.get("title")) || DEFAULT_POLL_TITLE;
  if (title.length > MAX_POLL_TITLE_LENGTH) {
    return {
      error: `Names can be up to ${MAX_POLL_TITLE_LENGTH} characters.`,
    };
  }
  const account = await getActionPollAccount();
  const parsedName = account
    ? { name: account.name }
    : parseDisplayName(formData);
  if ("error" in parsedName) return { error: parsedName.error };
  const books = parseBooks(String(formData.get("books") ?? ""));
  if (typeof books === "string") return { error: books };
  const times = parseTimes(formData);
  if (typeof times === "string") return { error: times };

  // A poll for an existing club: only its owner can start one.
  let club: { id: string; ownerId: string } | undefined;
  const clubId = clean(formData.get("clubId"));
  if (clubId) {
    if (!account) redirect("/signin");
    const found = await getOwnedBookClub(account.id, clubId);
    if (!found) {
      return { error: "Only the club owner can plan its next read." };
    }
    club = { id: found.id, ownerId: account.id };
  }

  let pollId: string;
  try {
    const created = await createPoll({
      title,
      organizerName: parsedName.name,
      options: books,
      club,
      organizerUserId: account?.id ?? null,
      times,
    });
    pollId = created.pollId;
    await setParticipantCookie(pollId, created.token);
  } catch (error) {
    logFailure("creation", error);
    return { error: "The poll could not be created. Please try again." };
  }
  redirect(`/plan/${pollId}`);
}

export async function submitBallotAction(
  _previous: PollActionState,
  formData: FormData,
): Promise<PollActionState> {
  const pollId = String(formData.get("pollId") ?? "");
  if (!isUuid(pollId)) return { error: "Invalid poll." };
  const account = await getActionPollAccount();
  const parsedName = account
    ? { name: account.name }
    : parseDisplayName(formData);
  if ("error" in parsedName) return { error: parsedName.error };

  const scores: Record<string, number> = {};
  for (const [field, value] of formData) {
    if (!field.startsWith("score:")) continue;
    const optionId = field.slice("score:".length);
    const score = Number(value);
    if (
      isUuid(optionId) &&
      Number.isInteger(score) &&
      score >= 0 &&
      score <= MAX_SCORE
    ) {
      scores[optionId] = score;
    }
  }

  try {
    const result = await submitBallot({
      pollId,
      tokenHash: await getParticipantTokenHash(pollId),
      userId: account?.id ?? null,
      displayName: parsedName.name,
      scores,
      times: formData.getAll("time").map(String).filter(isUuid),
    });
    if ("error" in result) return { error: result.error };
    if (result.token) await setParticipantCookie(pollId, result.token);
  } catch (error) {
    logFailure("ballot", error);
    return { error: "Your vote could not be saved. Please try again." };
  }
  revalidatePath(`/plan/${pollId}`);
  return { success: true };
}

export async function closePollAction(
  _previous: PollActionState,
  formData: FormData,
): Promise<PollActionState> {
  const pollId = String(formData.get("pollId") ?? "");
  if (!isUuid(pollId)) return { error: "Invalid poll." };
  try {
    const result = await closePoll(
      pollId,
      await getParticipantTokenHash(pollId),
      (await getActionPollAccount())?.id ?? null,
    );
    if (result.error) return result;
  } catch (error) {
    logFailure("close", error);
    return { error: "Voting could not be closed. Please try again." };
  }
  revalidatePath(`/plan/${pollId}`);
  redirect(`/plan/${pollId}`);
}

// The "checkout" step: remember which poll to come back to, then sign in.
// Only the poll id is stored, so the return path can't become an open redirect.
export async function deletePollAction(
  _previous: PollActionState,
  formData: FormData,
): Promise<PollActionState> {
  const pollId = String(formData.get("pollId") ?? "");
  if (!isUuid(pollId)) return { error: "Invalid poll." };
  let clubId: string | null;
  try {
    const result = await deletePoll(
      pollId,
      await getParticipantTokenHash(pollId),
      (await getActionPollAccount())?.id ?? null,
    );
    if ("error" in result) return result;
    clubId = result.clubId;
  } catch (error) {
    logFailure("delete", error);
    return { error: "The poll could not be deleted. Please try again." };
  }
  if (clubId) {
    revalidatePath(`/book-clubs/${clubId}`, "layout");
    redirect(`/book-clubs/${clubId}`);
  }
  redirect("/plan");
}

export async function continueToClubAction(formData: FormData) {
  const pollId = String(formData.get("pollId") ?? "");
  if (!isUuid(pollId)) redirect("/plan");
  (await cookies()).set(RETURN_POLL_COOKIE, pollId, returnPollCookieOptions);
  const { data: session } = await getActionSession();
  redirect(session?.user ? `/plan/${pollId}/join` : "/signup?from=plan");
}

export async function joinClubAction(
  _previous: PollActionState,
  formData: FormData,
): Promise<PollActionState> {
  const user = await requireVerifiedActionUser();
  const pollId = String(formData.get("pollId") ?? "");
  if (!isUuid(pollId)) return { error: "Invalid poll." };

  let destination: string;
  try {
    const result = await claimPoll(
      user.id,
      pollId,
      await getParticipantTokenHash(pollId),
    );
    if (result.status === "error") return { error: result.error };
    destination =
      result.status === "joined"
        ? `/book-clubs/${result.clubId}?joined=1`
        : `/plan/${pollId}?linked=1`;
  } catch (error) {
    logFailure("join", error);
    return { error: "Could not join the club. Please try again." };
  }
  await clearReturnPoll();
  revalidatePath("/book-clubs", "layout");
  revalidatePath(`/plan/${pollId}`);
  redirect(destination);
}

export type OrganizerLinkState = { error?: string; path?: string };

// The link is minted only when the organizer asks for it, so it isn't sitting
// in the page HTML. Each new link replaces the previous one.
export async function createOrganizerLinkAction(
  _previous: OrganizerLinkState,
  formData: FormData,
): Promise<OrganizerLinkState> {
  const pollId = String(formData.get("pollId") ?? "");
  if (!isUuid(pollId)) return { error: "Invalid poll." };
  try {
    const key = await rotateOrganizerResumeKey(
      pollId,
      await getParticipantTokenHash(pollId),
    );
    if (!key) return { error: "Only the organizer can create this link." };
    return { path: `/plan/${pollId}/resume?k=${key}` };
  } catch (error) {
    logFailure("organizer link", error);
    return { error: "The link could not be created. Please try again." };
  }
}
