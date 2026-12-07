import Link from "next/link";

// Public footer: a short "About us" and a few useful links. The About text
// is a first draft; edit it to tell your own story.
export function SiteFooter() {
  return (
    <footer className="border-t border-border bg-paper/70">
      <div className="mx-auto grid max-w-5xl gap-10 px-8 py-12 sm:grid-cols-[2fr_1fr_1fr]">
        <section aria-labelledby="about-heading" className="max-w-md">
          <p className="font-serif text-2xl">bookfolk</p>
          <h2
            id="about-heading"
            className="mt-6 text-[11px] font-medium tracking-[0.14em] text-muted-foreground uppercase"
          >
            About us
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
            bookfolk is a small, independent home for book clubs. Pick what to
            read together, plan the get-together, and keep your notes and
            favourite lines in one place, so more of your time goes to the books
            and the people you read them with.
          </p>
        </section>
        <nav aria-label="Get started">
          <h2 className="text-[11px] font-medium tracking-[0.14em] text-muted-foreground uppercase">
            Get started
          </h2>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <Link href="/plan" className="hover:underline">
                Plan your next read
              </Link>
            </li>
            <li>
              <Link href="/signup" className="hover:underline">
                Create an account
              </Link>
            </li>
            <li>
              <Link href="/signin" className="hover:underline">
                Sign in
              </Link>
            </li>
          </ul>
        </nav>
        <nav aria-label="Explore">
          <h2 className="text-[11px] font-medium tracking-[0.14em] text-muted-foreground uppercase">
            Explore
          </h2>
          <ul className="mt-3 space-y-2 text-sm">
            <li>
              <a href="#events" className="hover:underline">
                Events
              </a>
            </li>
            <li>
              <a href="#reading-room" className="hover:underline">
                From the reading room
              </a>
            </li>
          </ul>
        </nav>
      </div>
      <p className="border-t border-border py-5 text-center text-xs text-muted-foreground">
        © {new Date().getFullYear()} bookfolk
      </p>
    </footer>
  );
}
