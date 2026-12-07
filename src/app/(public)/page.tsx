import Image from "next/image";
import Link from "next/link";
import type { ReactNode } from "react";
import { SiteFooter } from "@/components/nav/site-footer";
import { buttonVariants } from "@/components/ui/button";

const HERO_IMAGE =
  "https://images.unsplash.com/photo-1495640452828-3df6795cf69b?auto=format";

// Placeholder content until real events and articles exist. Each card is
// clearly marked "Coming soon".
const EVENT_PLACEHOLDERS = [
  { kind: "Author talk", title: "Author events near you" },
  { kind: "Reading night", title: "Silent reading meetups" },
  { kind: "Book swap", title: "Community book swaps" },
];
const ARTICLE_PLACEHOLDERS = [
  { kind: "Guide", title: "Starting your first book club" },
  { kind: "Guide", title: "Choosing a book everyone will finish" },
  { kind: "Ideas", title: "Questions that get the talk going" },
];

function Section({
  id,
  eyebrow,
  title,
  intro,
  children,
}: {
  id: string;
  eyebrow: string;
  title: string;
  intro: string;
  children: ReactNode;
}) {
  return (
    <section id={id} className="scroll-mt-20 px-8 py-16">
      <div className="mx-auto max-w-5xl">
        <p className="text-[11px] font-medium tracking-[0.14em] text-muted-foreground uppercase">
          {eyebrow}
        </p>
        <h2 className="mt-2 font-serif text-3xl tracking-tight sm:text-4xl">
          {title}
        </h2>
        <p className="mt-3 max-w-xl text-muted-foreground">{intro}</p>
        <div className="mt-8">{children}</div>
      </div>
    </section>
  );
}

function PlaceholderCards({
  items,
}: {
  items: { kind: string; title: string }[];
}) {
  return (
    <ul className="grid gap-4 sm:grid-cols-3">
      {items.map((item) => (
        <li
          key={item.title}
          className="flex min-h-44 flex-col rounded-2xl border border-dashed border-border bg-card/60 p-5"
        >
          <p className="text-[11px] font-medium tracking-[0.14em] text-muted-foreground uppercase">
            {item.kind}
          </p>
          <p className="mt-2 font-serif text-xl leading-snug">{item.title}</p>
          <p className="mt-auto pt-6 text-sm text-muted-foreground italic">
            Coming soon
          </p>
        </li>
      ))}
    </ul>
  );
}

export default function Home() {
  return (
    <>
      <div className="relative flex min-h-[calc(100svh-4rem)] w-full flex-col">
        <Image
          src={HERO_IMAGE}
          alt="Books on a windowsill in sunset light"
          fill
          priority
          sizes="100vw"
          className="object-cover object-bottom"
        />
        <div
          aria-hidden
          className="absolute inset-0 bg-linear-to-r from-black/70 via-black/40 to-black/15"
        />
        <main className="relative z-10 flex flex-1 w-full flex-col items-start justify-center gap-8 px-8 py-12 sm:pl-20 md:pl-28 lg:pl-36">
          <div className="flex w-full max-w-2xl flex-col items-start gap-8">
            <h1 className="max-w-xl text-5xl font-semibold leading-tight tracking-tight text-white sm:text-6xl">
              Pick a book. <br />
              Connect with others.
            </h1>
            <p className="max-w-2xl text-xl leading-8 text-white/80 sm:text-2xl">
              A place to organize your book club. Then take it offline.
            </p>
            <div className="flex flex-col items-start gap-2">
              <Link href="/plan" className={buttonVariants({ size: "lg" })}>
                Plan your next read
              </Link>
              <p className="text-sm text-white/70">
                Pick a few books and share a link. Your friends score them, no
                account needed.
              </p>
            </div>
          </div>
        </main>
      </div>

      <Section
        id="events"
        eyebrow="Out and about"
        title="Bookish events"
        intro="Author talks, reading nights and book swaps worth leaving the house for."
      >
        <PlaceholderCards items={EVENT_PLACEHOLDERS} />
      </Section>

      <Section
        id="reading-room"
        eyebrow="From the reading room"
        title="Articles for book clubs"
        intro="Short guides and ideas for running a club people look forward to."
      >
        <PlaceholderCards items={ARTICLE_PLACEHOLDERS} />
      </Section>

      <SiteFooter />
    </>
  );
}
