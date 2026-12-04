import Link from "next/link";
import { Button, buttonVariants } from "@/components/ui/button";
import { signOut } from "@/lib/auth/actions";
import { getSession } from "@/lib/auth/server";

const outlineLink = buttonVariants({ variant: "outline" });

export async function NavBar() {
  const { data: session } = await getSession();

  return (
    <nav className="sticky top-0 z-50 w-full border-b bg-background/90 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="container mx-auto flex h-16 items-center justify-between px-4">
        <Link
          href="/"
          className="text-xl font-bold tracking-tight text-foreground"
        >
          bookfolk.
        </Link>
        <ul className="flex items-center gap-2">
          {session?.user ? (
            <>
              <li>
                <Link href="/book-clubs" className={outlineLink}>
                  Book Clubs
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
                  Sign In
                </Link>
              </li>
              <li>
                <Link href="/signup" className={buttonVariants()}>
                  Sign Up
                </Link>
              </li>
            </>
          )}
        </ul>
      </div>
    </nav>
  );
}
