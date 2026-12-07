import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  getPendingInvitationCount,
  hasBookClubs,
  isEmailVerified,
} from "@/lib/book-clubs";
import { getPostSignInPath, pathWithError } from "./post-signin-redirect";

vi.mock("@/lib/book-clubs", () => ({
  isEmailVerified: vi.fn(),
  getPendingInvitationCount: vi.fn(),
  hasBookClubs: vi.fn(),
}));
vi.mock("@/lib/polls/token", () => ({ RETURN_POLL_COOKIE: "return_poll" }));

describe("getPostSignInPath", () => {
  beforeEach(() => {
    vi.mocked(isEmailVerified).mockResolvedValue(true);
    vi.mocked(getPendingInvitationCount).mockResolvedValue(0);
    vi.mocked(hasBookClubs).mockResolvedValue(true);
  });

  it("sends unverified users to verify their email first", async () => {
    vi.mocked(isEmailVerified).mockResolvedValue(false);
    vi.mocked(getPendingInvitationCount).mockResolvedValue(2);
    expect(await getPostSignInPath("user")).toBe("/verify-email");
  });

  it("shows pending invitations before anything else", async () => {
    vi.mocked(getPendingInvitationCount).mockResolvedValue(1);
    expect(await getPostSignInPath("user")).toBe("/book-clubs/invited");
  });

  it("goes to the club list for members", async () => {
    expect(await getPostSignInPath("user")).toBe("/book-clubs");
  });

  it("suggests creating a club when the user has none", async () => {
    vi.mocked(hasBookClubs).mockResolvedValue(false);
    expect(await getPostSignInPath("user")).toBe("/book-clubs/new");
  });
});

describe("pathWithError", () => {
  it("encodes the message as a query parameter", () => {
    expect(pathWithError("/signin", "Wrong email & password")).toBe(
      "/signin?error=Wrong%20email%20%26%20password",
    );
  });

  it("falls back to a generic message", () => {
    expect(pathWithError("/signup")).toBe(
      `/signup?error=${encodeURIComponent("Something went wrong. Please try again.")}`,
    );
  });
});
