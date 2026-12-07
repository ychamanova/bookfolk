import { revalidatePath } from "next/cache";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { requireVerifiedActionUser } from "@/lib/auth/session";
import {
  acceptBookClubInvitation,
  createBookClubForUser,
  deleteBookClub,
  inviteToBookClub,
  leaveBookClub,
} from "@/lib/book-clubs";
import {
  acceptInvitation,
  createClub,
  deleteClub,
  inviteMember,
  leaveClub,
} from "./actions";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: vi.fn((path: string) => {
    throw new Error(`REDIRECT ${path}`);
  }),
}));
vi.mock("@/lib/auth/session", () => ({ requireVerifiedActionUser: vi.fn() }));
vi.mock("@/lib/meetings", () => ({
  addClubBook: vi.fn(),
  deleteClubBook: vi.fn(),
  getUnplannedPollWinner: vi.fn(),
  seedMeetingTimesFromPoll: vi.fn(),
}));
vi.mock("@/lib/book-clubs", () => ({
  acceptBookClubInvitation: vi.fn(),
  createBookClubForUser: vi.fn(),
  deleteBookClub: vi.fn(),
  inviteToBookClub: vi.fn(),
  leaveBookClub: vi.fn(),
}));

const userId = "11111111-1111-4111-8111-111111111111";
const clubId = "22222222-2222-4222-8222-222222222222";
const invitationId = "33333333-3333-4333-8333-333333333333";

function form(fields: Record<string, string>) {
  const data = new FormData();
  for (const [name, value] of Object.entries(fields)) data.set(name, value);
  return data;
}

beforeEach(() => {
  vi.mocked(requireVerifiedActionUser).mockResolvedValue({
    id: userId,
  } as Awaited<ReturnType<typeof requireVerifiedActionUser>>);
  vi.spyOn(console, "error").mockImplementation(() => {});
});

describe("createClub", () => {
  it("requires a name", async () => {
    expect(await createClub({}, form({ name: "   " }))).toEqual({
      error: "Enter a name for your book club.",
    });
    expect(createBookClubForUser).not.toHaveBeenCalled();
  });

  it("limits the name length", async () => {
    const result = await createClub({}, form({ name: "x".repeat(101) }));
    expect(result.error).toMatch(/up to 100 characters/);
  });

  it("creates the club with a trimmed name and opens it", async () => {
    vi.mocked(createBookClubForUser).mockResolvedValue(clubId);
    await expect(
      createClub({}, form({ name: "  Night Readers " })),
    ).rejects.toThrow(`REDIRECT /book-clubs/${clubId}`);
    expect(createBookClubForUser).toHaveBeenCalledWith(userId, "Night Readers");
    expect(revalidatePath).toHaveBeenCalledWith("/book-clubs", "layout");
  });

  it("reports database failures without leaking details", async () => {
    vi.mocked(createBookClubForUser).mockRejectedValue(
      new TypeError("connection to reader@example.com failed"),
    );
    expect(await createClub({}, form({ name: "Club" }))).toEqual({
      error: "The book club could not be created. Please try again.",
    });
    expect(console.error).toHaveBeenCalledWith("[book-clubs] creation failed", {
      type: "TypeError",
    });
  });
});

describe("inviteMember", () => {
  it("rejects a malformed club id", async () => {
    expect(
      await inviteMember({}, form({ clubId: "nope", email: "a@b.co" })),
    ).toEqual({ error: "Invalid book club." });
    expect(inviteToBookClub).not.toHaveBeenCalled();
  });

  it("returns the invitation result", async () => {
    vi.mocked(inviteToBookClub).mockResolvedValue({ success: true });
    expect(
      await inviteMember({}, form({ clubId, email: " friend@example.com " })),
    ).toEqual({ success: true });
    expect(inviteToBookClub).toHaveBeenCalledWith(
      userId,
      clubId,
      "friend@example.com",
    );
  });

  it("passes validation errors through", async () => {
    vi.mocked(inviteToBookClub).mockResolvedValue({
      error: "This address has already been invited.",
    });
    expect(
      await inviteMember({}, form({ clubId, email: "friend@example.com" })),
    ).toEqual({ error: "This address has already been invited." });
  });
});

describe("acceptInvitation", () => {
  it("rejects a malformed invitation id", async () => {
    expect(await acceptInvitation({}, form({ invitationId: "nope" }))).toEqual({
      error: "Invalid invitation.",
    });
  });

  it("explains when the invitation can't be accepted", async () => {
    vi.mocked(acceptBookClubInvitation).mockResolvedValue(null);
    const result = await acceptInvitation({}, form({ invitationId }));
    expect(result.error).toMatch(/unavailable/);
    expect(revalidatePath).not.toHaveBeenCalled();
  });

  it("opens the joined club", async () => {
    vi.mocked(acceptBookClubInvitation).mockResolvedValue(clubId);
    await expect(acceptInvitation({}, form({ invitationId }))).rejects.toThrow(
      `REDIRECT /book-clubs/${clubId}?joined=1`,
    );
  });
});

describe("deleteClub", () => {
  it("refuses non-owners", async () => {
    vi.mocked(deleteBookClub).mockResolvedValue(false);
    expect(await deleteClub({}, form({ clubId }))).toEqual({
      error: "Only the club owner can delete this book club.",
    });
  });

  it("returns to the club list after deleting", async () => {
    vi.mocked(deleteBookClub).mockResolvedValue(true);
    await expect(deleteClub({}, form({ clubId }))).rejects.toThrow(
      "REDIRECT /book-clubs",
    );
    expect(deleteBookClub).toHaveBeenCalledWith(userId, clubId);
  });
});

describe("leaveClub", () => {
  it("refuses users who aren't members", async () => {
    vi.mocked(leaveBookClub).mockResolvedValue(false);
    expect(await leaveClub({}, form({ clubId }))).toEqual({
      error: "You’re not a member of this book club.",
    });
  });

  it("returns to the club list after leaving", async () => {
    vi.mocked(leaveBookClub).mockResolvedValue(true);
    await expect(leaveClub({}, form({ clubId }))).rejects.toThrow(
      "REDIRECT /book-clubs",
    );
  });

  it("reports failures", async () => {
    vi.mocked(leaveBookClub).mockRejectedValue(new Error("boom"));
    expect(await leaveClub({}, form({ clubId }))).toEqual({
      error: "Could not leave the book club. Please try again.",
    });
  });
});
