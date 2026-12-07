// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it, vi } from "vitest";
import { ClubMenu } from "./club-menu";

vi.mock("@/app/(signed-in)/book-clubs/actions", () => ({
  deleteClub: vi.fn(async () => ({})),
  leaveClub: vi.fn(async () => ({})),
  inviteMember: vi.fn(async () => ({})),
  renameClub: vi.fn(async () => ({})),
}));

async function openMenu(role: "owner" | "member") {
  const user = userEvent.setup();
  render(<ClubMenu clubId="club-1" clubName="Night Readers" role={role} />);
  await user.click(
    screen.getByRole("button", { name: "Actions for Night Readers" }),
  );
  // Base UI opens the menu asynchronously.
  await screen.findAllByRole("menuitem");
  return user;
}

const itemNames = () =>
  screen.getAllByRole("menuitem").map((item) => item.textContent);

describe("ClubMenu", () => {
  it("lets owners invite members, rename or delete the club", async () => {
    await openMenu("owner");
    expect(itemNames()).toEqual([
      "Invite members",
      "Rename book club",
      "Delete book club",
    ]);
  });

  it("lets members leave the club", async () => {
    await openMenu("member");
    expect(itemNames()).toEqual(["Leave book club"]);
  });

  it("opens the delete confirmation from the menu", async () => {
    const user = await openMenu("owner");
    await user.click(
      screen.getByRole("menuitem", { name: "Delete book club" }),
    );
    expect(
      await screen.findByRole("dialog", { name: "Delete Night Readers?" }),
    ).toBeTruthy();
    expect(
      screen.getByRole("button", { name: "Delete permanently" }),
    ).toBeTruthy();
  });

  it("opens the invite dialog from the menu", async () => {
    const user = await openMenu("owner");
    await user.click(screen.getByRole("menuitem", { name: "Invite members" }));
    expect(
      await screen.findByRole("dialog", { name: "Invite a member" }),
    ).toBeTruthy();
    expect(screen.getByLabelText("Email address")).toBeTruthy();
  });

  it("opens the rename dialog with the current name filled in", async () => {
    const user = await openMenu("owner");
    await user.click(
      screen.getByRole("menuitem", { name: "Rename book club" }),
    );
    expect(
      await screen.findByRole("dialog", { name: "Rename book club" }),
    ).toBeTruthy();
    expect(
      (screen.getByLabelText("Book club name") as HTMLInputElement).value,
    ).toBe("Night Readers");
  });

  it("closes the dialog on cancel", async () => {
    const user = await openMenu("member");
    await user.click(screen.getByRole("menuitem", { name: "Leave book club" }));
    await screen.findByRole("dialog", { name: "Leave Night Readers?" });
    await user.click(screen.getByRole("button", { name: "Cancel" }));
    await vi.waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  });
});
