"use server";

import { revalidatePath } from "next/cache";
import { requireVerifiedActionUser } from "@/lib/auth/session";
import { getBookClubForUser } from "@/lib/book-clubs";
import { collapseWhitespace, logActionFailure, readField } from "@/lib/form";
import {
  addMeetingEntry,
  deleteMeetingEntry,
  type EntryKind,
  getClubBook,
  setMeetingDetails,
  setRsvp,
} from "@/lib/meetings";
import { isUuid } from "@/lib/uuid";

export type MeetingActionState = { error?: string; success?: boolean };

const MAX_PLACE_LENGTH = 200;
const MAX_ENTRY_LENGTH = 500;

const logFailure = (action: string, error: unknown) =>
  logActionFailure("meetings", action, error);

// The signed-in user, their club and the meeting, or an error.
async function loadContext(formData: FormData) {
  const user = await requireVerifiedActionUser();
  const clubId = readField(formData, "clubId");
  const meetingId = readField(formData, "meetingId");
  if (!isUuid(clubId) || !isUuid(meetingId)) {
    return { error: "Invalid meeting." };
  }
  const [club, meeting] = await Promise.all([
    getBookClubForUser(user.id, clubId),
    getClubBook(clubId, meetingId),
  ]);
  if (!club) return { error: "You’re not in this book club." };
  if (!meeting) return { error: "This meeting no longer exists." };
  return { user, club, meeting };
}

function done(clubId: string): MeetingActionState {
  revalidatePath(`/book-clubs/${clubId}`, "layout");
  return { success: true };
}

export async function saveMeetingDetails(
  _previous: MeetingActionState,
  formData: FormData,
): Promise<MeetingActionState> {
  const context = await loadContext(formData);
  if ("error" in context) return context;
  const { club, meeting } = context;
  if (club.role !== "owner") {
    return { error: "Only the club owner can set the date and place." };
  }

  const rawStartsAt = readField(formData, "startsAt");
  const startsAt = rawStartsAt ? new Date(rawStartsAt) : null;
  if (startsAt && Number.isNaN(startsAt.getTime())) {
    return { error: "Pick a valid date and time." };
  }
  const place = collapseWhitespace(readField(formData, "place"));
  if (place.length > MAX_PLACE_LENGTH) {
    return { error: `Places can be up to ${MAX_PLACE_LENGTH} characters.` };
  }

  try {
    await setMeetingDetails(club.id, meeting.id, {
      startsAt: startsAt?.toISOString() ?? null,
      place: place || null,
    });
  } catch (error) {
    logFailure("save details", error);
    return { error: "The meeting could not be saved. Please try again." };
  }
  return done(club.id);
}

export async function saveRsvp(
  _previous: MeetingActionState,
  formData: FormData,
): Promise<MeetingActionState> {
  const context = await loadContext(formData);
  if ("error" in context) return context;
  const { user, club, meeting } = context;
  const status = readField(formData, "status");
  if (status !== "going" && status !== "not_going") {
    return { error: "Choose going or not going." };
  }
  try {
    await setRsvp(meeting.id, user.id, status);
  } catch (error) {
    logFailure("rsvp", error);
    return { error: "Your answer could not be saved. Please try again." };
  }
  return done(club.id);
}

export async function addEntry(
  _previous: MeetingActionState,
  formData: FormData,
): Promise<MeetingActionState> {
  const context = await loadContext(formData);
  if ("error" in context) return context;
  const { user, club, meeting } = context;
  const kind = readField(formData, "kind") as EntryKind;
  if (kind !== "question" && kind !== "item") {
    return { error: "Invalid entry." };
  }
  const body = collapseWhitespace(readField(formData, "body"));
  if (!body) {
    return {
      error:
        kind === "question" ? "Write a question." : "Say what you’re bringing.",
    };
  }
  if (body.length > MAX_ENTRY_LENGTH) {
    return { error: `Keep it under ${MAX_ENTRY_LENGTH} characters.` };
  }
  try {
    await addMeetingEntry(meeting.id, user.id, kind, body);
  } catch (error) {
    logFailure("add entry", error);
    return { error: "That could not be saved. Please try again." };
  }
  return done(club.id);
}

export async function removeEntry(
  _previous: MeetingActionState,
  formData: FormData,
): Promise<MeetingActionState> {
  const context = await loadContext(formData);
  if ("error" in context) return context;
  const { user, club, meeting } = context;
  const entryId = readField(formData, "entryId");
  if (!isUuid(entryId)) return { error: "Invalid entry." };
  let removed: boolean;
  try {
    removed = await deleteMeetingEntry(
      meeting.id,
      entryId,
      user.id,
      club.role === "owner",
    );
  } catch (error) {
    logFailure("remove entry", error);
    return { error: "That could not be removed. Please try again." };
  }
  if (!removed) return { error: "You can only remove your own entries." };
  return done(club.id);
}
