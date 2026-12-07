import Link from "next/link";
import { Logo } from "@/components/nav/logo";
import { Button, buttonVariants } from "@/components/ui/button";
import { signOut } from "@/lib/auth/actions";
import { getSession } from "@/lib/auth/server";

const outlineLink = buttonVariants({ variant: "outline" });

export async function NavBar() {
  const { data: session } = await getSession();

  return (
    <nav className="sticky top-0 z-50 w-full border-b border-sidebar-border bg-sidebar text-sidebar-foreground">
      <div className="flex h-16 items-center justify-between px-6">
        <Logo />
        <ul className="flex items-center gap-2">
          {session?.user ? (
            <>
              <li>
                <Link href="/book-clubs" className={outlineLink}>
                  Your clubs
                </Link>
              </li>
              <li>
                <Link href="/account" className={outlineLink}>
                  Account
                </Link>
              </li>
              <li>
                <form action={signOut}>
                  <Button type="submit" variant="outline">
                    Log out
                  </Button>
                </form>
              </li>
            </>
          ) : (
            <>
              <li>
                <Link href="/signin" className={outlineLink}>
                  Sign in
                </Link>
              </li>
              <li>
                <Link href="/signup" className={buttonVariants()}>
                  Sign up
                </Link>
              </li>
            </>
          )}
        </ul>
      </div>
    </nav>
  );
}
