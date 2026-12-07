"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireVerifiedActionUser } from "@/lib/auth/session";
import {
  acceptBookClubInvitation,
  createBookClubForUser,
  deleteBookClub,
  getBookClubForUser,
  inviteToBookClub,
  leaveBookClub,
  renameBookClub,
} from "@/lib/book-clubs";
import { normalizeBook } from "@/lib/books";
import { MAX_CLUB_NAME_LENGTH } from "@/lib/club-constants";
import { collapseWhitespace, logActionFailure, readField } from "@/lib/form";
import {
  addClubBook,
  deleteClubBook,
  getUnplannedPollWinner,
  seedMeetingTimesFromPoll,
} from "@/lib/meetings";
import { isUuid } from "@/lib/uuid";

export type ClubActionState = { error?: string; success?: boolean };

const logFailure = (action: string, error: unknown) =>
  logActionFailure("book-clubs", action, error);

// The sidebar in the signed-in layout lists clubs and invitations.
function refreshSidebar() {
  revalidatePath("/book-clubs", "layout");
}

function parseClubName(formData: FormData) {
  const name = collapseWhitespace(readField(formData, "name"));
  if (!name) return { error: "Enter a name for your book club." };
  if (name.length > MAX_CLUB_NAME_LENGTH) {
    return {
      error: `Book club names can be up to ${MAX_CLUB_NAME_LENGTH} characters.`,
    };
  }
  return { name };
}

export async function createClub(
  _previous: ClubActionState,
  formData: FormData,
): Promise<ClubActionState> {
  const user = await requireVerifiedActionUser();
  const parsed = parseClubName(formData);
  if ("error" in parsed) return parsed;
  const { name } = parsed;

  let clubId: string;
  try {
    clubId = await createBookClubForUser(user.id, name);
  } catch (error) {
    logFailure("creation", error);
    return { error: "The book club could not be created. Please try again." };
  }
  refreshSidebar();
  redirect(`/book-clubs/${clubId}`);
}

export async function renameClub(
  _previous: ClubActionState,
  formData: FormData,
): Promise<ClubActionState> {
  const user = await requireVerifiedActionUser();
  const clubId = readField(formData, "clubId");
  if (!isUuid(clubId)) return { error: "Invalid book club." };
  const parsed = parseClubName(formData);
  if ("error" in parsed) return parsed;

  let renamed: boolean;
  try {
    renamed = await renameBookClub(user.id, clubId, parsed.name);
  } catch (error) {
    logFailure("rename", error);
    return { error: "The book club could not be renamed. Please try again." };
  }
  if (!renamed) {
    return { error: "Only the club owner can rename this book club." };
  }
  refreshSidebar();
  return { success: true };
}

// Club books (each with its own meeting) can only be added or removed by
// the owner.
async function ownedClubFrom(formData: FormData) {
  const user = await requireVerifiedActionUser();
  const clubId = readField(formData, "clubId");
  if (!isUuid(clubId)) return { error: "Invalid book club." };
  const club = await getBookClubForUser(user.id, clubId);
  if (club?.role !== "owner") {
    return { error: "Only the club owner can change the club’s books." };
  }
  return { club, userId: user.id };
}

function refreshClub(clubId: string) {
  revalidatePath(`/book-clubs/${clubId}`, "layout");
  revalidatePath("/shelf", "layout");
}

// Adds a book to the club's list without running a poll, and puts it on
// every member's shelf as "Reading".
export async function addClubBookAction(
  _previous: ClubActionState,
  formData: FormData,
): Promise<ClubActionState> {
  const owned = await ownedClubFrom(formData);
  if ("error" in owned) return owned;
  const book = normalizeBook({
    title: readField(formData, "title"),
    author: readField(formData, "author"),
    openLibraryKey: readField(formData, "openLibraryKey"),
    coverId: readField(formData, "coverId"),
  });
  if (!book) return { error: "Search for a book or type its title." };
  if ("error" in book) return book;
  try {
    await addClubBook(owned.club.id, book);
  } catch (error) {
    logFailure("add club book", error);
    return { error: "The book could not be added. Please try again." };
  }
  refreshClub(owned.club.id);
  return { success: true };
}

// Puts the latest poll winner on the club's list so a meeting can be planned
// around it.
export async function planPollWinnerAction(
  _previous: ClubActionState,
  formData: FormData,
): Promise<ClubActionState> {
  const owned = await ownedClubFrom(formData);
  if ("error" in owned) return owned;
  const winner = await getUnplannedPollWinner(owned.club.id);
  if (!winner) return { error: "That book is already on the club’s list." };
  let meetingId: string;
  try {
    meetingId = await addClubBook(owned.club.id, {
      title: winner.title,
      author: winner.author,
      openLibraryKey: winner.openLibraryKey,
      coverId: winner.coverId,
    });
    await seedMeetingTimesFromPoll(meetingId, winner.pollId, owned.userId);
  } catch (error) {
    logFailure("plan poll winner", error);
    return { error: "The book could not be added. Please try again." };
  }
  refreshClub(owned.club.id);
  redirect(`/book-clubs/${owned.club.id}/meetings/${meetingId}`);
}

// Removes a book from the club, with its meeting, questions, RSVPs and
// bring-list. Members' shelves keep the book.
export async function deleteClubBookAction(
  _previous: ClubActionState,
  formData: FormData,
): Promise<ClubActionState> {
  const owned = await ownedClubFrom(formData);
  if ("error" in owned) return owned;
  const meetingId = readField(formData, "meetingId");
  if (!isUuid(meetingId)) return { error: "Invalid book." };
  let deleted: boolean;
  try {
    deleted = await deleteClubBook(owned.club.id, meetingId);
  } catch (error) {
    logFailure("delete club book", error);
    return { error: "The book could not be removed. Please try again." };
  }
  if (!deleted) return { error: "This book is no longer on the club’s list." };
  refreshClub(owned.club.id);
  return { success: true };
}

export async function inviteMember(
  _previous: ClubActionState,
  formData: FormData,
): Promise<ClubActionState> {
  const user = await requireVerifiedActionUser();
  const clubId = readField(formData, "clubId");
  if (!isUuid(clubId)) return { error: "Invalid book club." };

  try {
    const result = await inviteToBookClub(
      user.id,
      clubId,
      readField(formData, "email"),
    );
    refreshSidebar();
    return result;
  } catch (error) {
    logFailure("invitation", error);
    return { error: "The invitation could not be saved. Please try again." };
  }
}

export async function acceptInvitation(
  _previous: ClubActionState,
  formData: FormData,
): Promise<ClubActionState> {
  const user = await requireVerifiedActionUser();
  const invitationId = readField(formData, "invitationId");
  if (!isUuid(invitationId)) return { error: "Invalid invitation." };

  let clubId: string | null;
  try {
    clubId = await acceptBookClubInvitation(user.id, invitationId);
  } catch (error) {
    logFailure("acceptance", error);
    return { error: "Could not accept the invitation. Please try again." };
  }
  if (!clubId) {
    return {
      error:
        "This invitation is unavailable, or your email still needs verification. Refresh and try again.",
    };
  }
  refreshSidebar();
  redirect(`/book-clubs/${clubId}?joined=1`);
}

export async function deleteClub(
  _previous: ClubActionState,
  formData: FormData,
): Promise<ClubActionState> {
  const user = await requireVerifiedActionUser();
  const clubId = readField(formData, "clubId");
  if (!isUuid(clubId)) return { error: "Invalid book club." };

  let deleted: boolean;
  try {
    deleted = await deleteBookClub(user.id, clubId);
  } catch (error) {
    logFailure("deletion", error);
    return { error: "The book club could not be deleted. Please try again." };
  }
  if (!deleted) {
    return { error: "Only the club owner can delete this book club." };
  }
  refreshSidebar();
  redirect("/book-clubs");
}

export async function leaveClub(
  _previous: ClubActionState,
  formData: FormData,
): Promise<ClubActionState> {
  const user = await requireVerifiedActionUser();
  const clubId = readField(formData, "clubId");
  if (!isUuid(clubId)) return { error: "Invalid book club." };

  let left: boolean;
  try {
    left = await leaveBookClub(user.id, clubId);
  } catch (error) {
    logFailure("leave", error);
    return { error: "Could not leave the book club. Please try again." };
  }
  if (!left) return { error: "You’re not a member of this book club." };
  refreshSidebar();
  redirect("/book-clubs");
}
