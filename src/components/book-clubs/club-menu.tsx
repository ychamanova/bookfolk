"use client";

import { Menu } from "@base-ui/react/menu";
import { useRef, useState } from "react";
import { deleteClub, leaveClub } from "@/app/(signed-in)/book-clubs/actions";
import { InviteMemberDialog } from "@/components/book-clubs/invite-member-dialog";
import { RenameClubDialog } from "@/components/book-clubs/rename-club-dialog";
import { Button } from "@/components/ui/button";
import { ConfirmActionDialog } from "@/components/ui/confirm-action-dialog";
import type { ClubRole } from "@/lib/book-clubs";
import { cn } from "@/lib/utils";

type DialogName = "invite" | "rename" | "delete" | "leave";

const MENU_ITEMS: Record<
  ClubRole,
  { dialog: DialogName; label: string; destructive?: boolean }[]
> = {
  owner: [
    { dialog: "invite", label: "Invite members" },
    { dialog: "rename", label: "Rename book club" },
    { dialog: "delete", label: "Delete book club", destructive: true },
  ],
  member: [{ dialog: "leave", label: "Leave book club", destructive: true }],
};

// Owners can invite, rename and delete; members can leave. Each menu item opens a
// dialog, but only once the menu has finished closing, so the menu's focus
// restoration and the dialog's focus trap never compete.
export function ClubMenu({
  clubId,
  clubName,
  role,
}: {
  clubId: string;
  clubName: string;
  role: ClubRole;
}) {
  const [dialog, setDialog] = useState<DialogName | null>(null);
  const requested = useRef<DialogName | null>(null);

  const dialogProps = (name: DialogName) => ({
    clubId,
    open: dialog === name,
    onOpenChange: (open: boolean) => {
      if (!open) setDialog(null);
    },
  });

  return (
    <>
      <Menu.Root
        onOpenChangeComplete={(open) => {
          if (open) return;
          setDialog(requested.current);
          requested.current = null;
        }}
      >
        <Menu.Trigger
          render={<Button variant="ghost" size="icon" />}
          aria-label={`Actions for ${clubName}`}
        >
          <span aria-hidden className="text-xl leading-none">
            ⋯
          </span>
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Positioner align="end" sideOffset={4} className="z-50">
            <Menu.Popup className="min-w-48 rounded-xl border border-border bg-popover p-1 text-popover-foreground shadow-lg outline-none">
              {MENU_ITEMS[role].map((item) => (
                <Menu.Item
                  key={item.dialog}
                  className={cn(
                    "flex w-full cursor-default items-center rounded-lg px-3 py-2 text-sm outline-none select-none data-highlighted:bg-muted",
                    item.destructive && "text-destructive",
                  )}
                  onClick={() => {
                    requested.current = item.dialog;
                  }}
                >
                  {item.label}
                </Menu.Item>
              ))}
            </Menu.Popup>
          </Menu.Positioner>
        </Menu.Portal>
      </Menu.Root>
      {role === "owner" ? (
        <>
          <InviteMemberDialog clubName={clubName} {...dialogProps("invite")} />
          <RenameClubDialog clubName={clubName} {...dialogProps("rename")} />
          <ConfirmActionDialog
            fieldValue={clubId}
            title={`Delete ${clubName}?`}
            description="This permanently deletes the book club, removes all of its members, and cancels any pending invitations. This can’t be undone."
            confirmLabel="Delete permanently"
            pendingLabel="Deleting…"
            action={deleteClub}
            {...dialogProps("delete")}
          />
        </>
      ) : (
        <ConfirmActionDialog
          fieldValue={clubId}
          title={`Leave ${clubName}?`}
          description="You’ll lose access to this book club. You can rejoin only if the owner invites you again."
          confirmLabel="Leave book club"
          pendingLabel="Leaving…"
          action={leaveClub}
          {...dialogProps("leave")}
        />
      )}
    </>
  );
}
