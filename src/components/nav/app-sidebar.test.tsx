// @vitest-environment jsdom
import { render, screen, within } from "@testing-library/react";
import { usePathname } from "next/navigation";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { AppSidebar } from "./app-sidebar";

vi.mock("next/navigation", () => ({
  usePathname: vi.fn(),
  useRouter: () => ({ refresh: vi.fn() }),
}));
vi.mock("@/lib/auth/actions", () => ({ signOut: vi.fn() }));

const clubs = [
  { id: "club-1", name: "Night Readers" },
  { id: "club-2", name: "Poetry Circle" },
];

function renderSidebar(pathname: string, invitationCount = 0) {
  vi.mocked(usePathname).mockReturnValue(pathname);
  render(
    <AppSidebar
      user={{ name: "Ada", email: "ada@example.com" }}
      clubs={clubs}
      invitationCount={invitationCount}
    />,
  );
  // The desktop sidebar; the mobile drawer stays closed.
  return within(screen.getByRole("navigation", { name: "Main navigation" }));
}

beforeEach(() => {
  window.matchMedia = vi.fn().mockReturnValue({
    matches: false,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
  });
});

describe("AppSidebar", () => {
  it("lists every club", () => {
    const nav = renderSidebar("/book-clubs");
    expect(nav.getByRole("link", { name: "Night Readers" })).toHaveProperty(
      "pathname",
      "/book-clubs/club-1",
    );
    expect(nav.getByRole("link", { name: "Poetry Circle" })).toBeTruthy();
  });

  it("marks only the current club as the current page", () => {
    const nav = renderSidebar("/book-clubs/club-2");
    const current = nav
      .getAllByRole("link")
      .filter((link) => link.getAttribute("aria-current") === "page");
    expect(current.map((link) => link.textContent)).toEqual(["Poetry Circle"]);
  });

  it("highlights Your clubs on the club list and new club pages", () => {
    for (const path of ["/book-clubs", "/book-clubs/new"]) {
      const nav = renderSidebar(path);
      expect(
        nav
          .getByRole("link", { name: "Your clubs" })
          .getAttribute("aria-current"),
      ).toBe("page");
      document.body.innerHTML = "";
    }
  });

  it("shows the pending invitation count", () => {
    expect(
      renderSidebar("/account", 3).getByRole("link", { name: "Invited (3)" }),
    ).toBeTruthy();
  });

  it("hides the count when there are no invitations", () => {
    expect(
      renderSidebar("/account").getByRole("link", { name: "Invited" }),
    ).toBeTruthy();
  });
});
