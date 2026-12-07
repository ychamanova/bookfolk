"use client";

import { Dialog } from "@base-ui/react/dialog";
import {
  BookOpen01Icon,
  Bookshelf01Icon,
  Cancel01Icon,
  Logout01Icon,
  Mail01Icon,
  Menu01Icon,
  UserCircleIcon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon, type IconSvgElement } from "@hugeicons/react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Logo } from "@/components/nav/logo";
import { Button } from "@/components/ui/button";
import { signOut } from "@/lib/auth/actions";
import { cn } from "@/lib/utils";

type SidebarUser = { name?: string | null; email: string };
type SidebarClub = { id: string; name: string };
type SidebarData = {
  user: SidebarUser;
  clubs: SidebarClub[];
  invitationCount: number;
};

const linkClass =
  "rounded-xl text-sm transition-colors outline-none hover:bg-sidebar-accent/60 focus-visible:ring-2 focus-visible:ring-sidebar-ring";
const activeClass = "bg-sidebar-accent text-sidebar-accent-foreground";

function NavLink({
  href,
  active,
  icon,
  onNavigate,
  className,
  children,
}: {
  href: string;
  active: boolean;
  icon?: IconSvgElement;
  onNavigate?: () => void;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      onNavigate={onNavigate}
      aria-current={active ? "page" : undefined}
      className={cn(linkClass, className, active && activeClass)}
    >
      {icon && <HugeiconsIcon icon={icon} className="size-5" aria-hidden />}
      {children}
    </Link>
  );
}

function SidebarContent({
  user,
  clubs,
  invitationCount,
  onNavigate,
}: SidebarData & { onNavigate?: () => void }) {
  const pathname = usePathname();
  const topLevel = "flex items-center gap-3 px-3 py-3 font-medium";

  return (
    <>
      <Logo onNavigate={onNavigate} />
      <nav aria-label="Main navigation" className="mt-10">
        <ul className="space-y-2">
          <li>
            <NavLink
              href="/book-clubs"
              icon={BookOpen01Icon}
              active={
                pathname === "/book-clubs" || pathname === "/book-clubs/new"
              }
              onNavigate={onNavigate}
              className={topLevel}
            >
              Your clubs
            </NavLink>
            {clubs.length > 0 && (
              <ul className="mt-1 ml-5 space-y-1 border-l border-sidebar-border pl-3">
                {clubs.map((club) => (
                  <li key={club.id}>
                    <NavLink
                      href={`/book-clubs/${club.id}`}
                      active={pathname === `/book-clubs/${club.id}`}
                      onNavigate={onNavigate}
                      className="block truncate rounded-lg px-3 py-2 aria-[current=page]:font-medium"
                    >
                      {club.name}
                    </NavLink>
                  </li>
                ))}
              </ul>
            )}
          </li>
          <li>
            <NavLink
              href="/book-clubs/invited"
              icon={Mail01Icon}
              active={pathname === "/book-clubs/invited"}
              onNavigate={onNavigate}
              className={topLevel}
            >
              Invited{invitationCount > 0 && ` (${invitationCount})`}
            </NavLink>
          </li>
          <li>
            <NavLink
              href="/shelf"
              icon={Bookshelf01Icon}
              active={pathname.startsWith("/shelf")}
              onNavigate={onNavigate}
              className={topLevel}
            >
              My shelf
            </NavLink>
          </li>
          <li>
            <NavLink
              href="/account"
              icon={UserCircleIcon}
              active={pathname === "/account"}
              onNavigate={onNavigate}
              className={topLevel}
            >
              Account
            </NavLink>
          </li>
        </ul>
      </nav>
      <div className="mt-auto border-t border-sidebar-border pt-5">
        <p className="truncate text-sm font-semibold">
          {user.name || user.email}
        </p>
        {user.name && (
          <p className="mt-1 truncate text-xs text-muted-foreground">
            {user.email}
          </p>
        )}
        <form action={signOut} className="mt-4">
          <Button
            type="submit"
            variant="ghost"
            className="w-full justify-start"
          >
            <HugeiconsIcon icon={Logout01Icon} className="size-4" aria-hidden />
            Log out
          </Button>
        </form>
      </div>
    </>
  );
}

export function AppSidebar({ user, clubs, invitationCount }: SidebarData) {
  const [open, setOpen] = useState(false);
  const router = useRouter();

  // The layout does not re-render on soft navigation, so refresh the club list
  // and invitation badge whenever the user comes back to the tab.
  useEffect(() => {
    const refresh = () => {
      if (document.visibilityState === "visible") router.refresh();
    };
    document.addEventListener("visibilitychange", refresh);
    return () => document.removeEventListener("visibilitychange", refresh);
  }, [router]);

  useEffect(() => {
    const desktop = window.matchMedia("(min-width: 48rem)");
    const closeOnDesktop = () => {
      if (desktop.matches) setOpen(false);
    };
    desktop.addEventListener("change", closeOnDesktop);
    return () => desktop.removeEventListener("change", closeOnDesktop);
  }, []);

  return (
    <>
      <aside className="sticky top-0 hidden h-dvh w-64 shrink-0 flex-col gap-6 overflow-y-auto border-r border-sidebar-border bg-sidebar/50 backdrop-blur-md p-6 text-sidebar-foreground md:flex">
        <SidebarContent
          user={user}
          clubs={clubs}
          invitationCount={invitationCount}
        />
      </aside>
      <header className="sticky top-0 z-40 flex h-16 shrink-0 items-center justify-between border-b border-sidebar-border bg-sidebar/50 backdrop-blur-md px-6 text-sidebar-foreground md:hidden">
        <Logo />
        <Dialog.Root open={open} onOpenChange={setOpen}>
          <Dialog.Trigger
            render={<Button variant="ghost" size="icon" />}
            aria-label="Open navigation"
          >
            <HugeiconsIcon icon={Menu01Icon} className="size-5" aria-hidden />
          </Dialog.Trigger>
          <Dialog.Portal>
            <Dialog.Backdrop className="fixed inset-0 z-50 bg-black/40" />
            <Dialog.Popup className="fixed inset-y-0 left-0 z-50 flex w-72 max-w-[calc(100%-3rem)] flex-col gap-6 overflow-y-auto border-r border-sidebar-border bg-sidebar p-6 text-sidebar-foreground outline-none">
              <Dialog.Title className="sr-only">Navigation</Dialog.Title>
              <Dialog.Close
                render={<Button variant="ghost" size="icon" />}
                aria-label="Close navigation"
                className="absolute top-4 right-4"
              >
                <HugeiconsIcon
                  icon={Cancel01Icon}
                  className="size-5"
                  aria-hidden
                />
              </Dialog.Close>
              <SidebarContent
                user={user}
                clubs={clubs}
                invitationCount={invitationCount}
                onNavigate={() => setOpen(false)}
              />
            </Dialog.Popup>
          </Dialog.Portal>
        </Dialog.Root>
      </header>
    </>
  );
}
