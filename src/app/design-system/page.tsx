import {
  Add01Icon,
  ArrowRight02Icon,
  Bookmark01Icon,
  Calendar03Icon,
  Comment01Icon,
  Leaf01Icon,
  Notification01Icon,
} from "@hugeicons/core-free-icons";
import { HugeiconsIcon } from "@hugeicons/react";
import type { Metadata } from "next";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Eyebrow } from "@/components/ui/eyebrow";
import { Progress } from "@/components/ui/progress";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "The Reading Room · bookfolk" };

const PALETTE = [
  { name: "White", hex: "#FFFFFF", className: "bg-white" },
  { name: "Paper", hex: "#FBFBFB", className: "bg-paper" },
  { name: "Peach", hex: "#FBD3CA", className: "bg-peach" },
  { name: "Butter", hex: "#FCF1A2", className: "bg-butter" },
  { name: "Ink", hex: "#1B1A2E", className: "bg-ink" },
  { name: "Sage", hex: "#B4C6A6", className: "bg-sage" },
];

const READERS = [
  { initials: "MK", className: "bg-peach" },
  { initials: "JO", className: "bg-butter" },
  { initials: "SA", className: "bg-sage" },
];

function Avatar({
  initials,
  className,
}: {
  initials: string;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "inline-flex size-7 items-center justify-center rounded-full border-2 border-background text-[10px] font-semibold",
        className,
      )}
    >
      {initials}
    </span>
  );
}

function TinyCover({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        "flex shrink-0 flex-col items-center justify-center rounded-sm border border-ink/10 bg-peach px-1 text-center font-serif leading-tight shadow-sm",
        className,
      )}
    >
      A Place to Begin
    </div>
  );
}

// Hand-drawn hero book: a peach cover with a butter ribbon and a sage sprig.
function HeroBook() {
  return (
    <div className="relative hidden h-64 w-72 shrink-0 md:block" aria-hidden>
      <div className="absolute right-6 bottom-2 left-0 h-6 rounded-[50%] bg-ink/5" />
      <div className="absolute top-4 left-10 h-56 w-44 -rotate-6 rounded-r-lg rounded-l-sm border border-ink/15 bg-peach shadow-md">
        <div className="absolute inset-y-0 left-3 w-px bg-ink/20" />
        <div className="absolute -top-2 right-8 h-12 w-4 bg-butter [clip-path:polygon(0_0,100%_0,100%_100%,50%_80%,0_100%)]" />
        <div className="absolute inset-x-7 top-9 bottom-9 flex flex-col items-center justify-center rounded-t-full rounded-b-[3rem] border border-ink/25 text-center font-serif">
          <span className="text-[9px] tracking-[0.2em] uppercase">
            Elena Reed
          </span>
          <span className="mt-2 text-xl leading-tight">
            A Place
            <br />
            to Begin
          </span>
        </div>
      </div>
      <div className="absolute top-6 right-6 rotate-6 rounded-sm border border-border bg-background px-3 py-2 font-serif shadow-sm">
        <span className="block text-[8px] tracking-[0.2em] uppercase">
          Your place
        </span>
        <span className="text-sm">is saved.</span>
      </div>
      <svg
        viewBox="0 0 60 120"
        className="absolute right-4 bottom-4 h-28 text-sage-deep"
        fill="none"
      >
        <title>Sage sprig</title>
        <path d="M30 118 C28 80 34 50 40 10" stroke="currentColor" />
        {[20, 45, 70, 92].map((y, i) => (
          <ellipse
            key={y}
            cx={i % 2 ? 22 : 46}
            cy={y}
            rx="11"
            ry="6"
            transform={`rotate(${i % 2 ? 30 : -30} ${i % 2 ? 22 : 46} ${y})`}
            className="fill-sage"
            stroke="currentColor"
            strokeWidth="0.8"
          />
        ))}
      </svg>
    </div>
  );
}

function LibraryCardStamp() {
  return (
    <div className="flex h-20 w-24 shrink-0 -rotate-6 flex-col items-center justify-center border border-ink/40 bg-butter font-serif shadow-sm">
      <span className="text-[8px] tracking-[0.15em] uppercase">
        Readers club
      </span>
      <span className="text-xl font-semibold">DEC 19</span>
      <span className="text-[7px] tracking-[0.12em] uppercase">
        Your place is saved
      </span>
    </div>
  );
}

function RibbonPage() {
  return (
    <div className="relative h-20 w-16 shrink-0 rounded-sm border border-border bg-background">
      <div className="absolute top-0 right-3 h-12 w-3 bg-butter [clip-path:polygon(0_0,100%_0,100%_100%,50%_80%,0_100%)]" />
      <div className="absolute inset-x-3 bottom-4 space-y-1.5">
        <div className="h-px bg-border" />
        <div className="h-px bg-border" />
        <div className="h-px w-2/3 bg-border" />
      </div>
    </div>
  );
}

function BreathingRoom() {
  return (
    <div className="w-24 shrink-0 space-y-1 text-center font-serif text-muted-foreground">
      <p className="text-foreground">a little</p>
      <p>breathing</p>
      <p>room.</p>
    </div>
  );
}

const DETAILS = [
  {
    art: <LibraryCardStamp />,
    title: "The library card",
    body: "Fine rules and a date stamp make gatherings feel considered.",
  },
  {
    art: <RibbonPage />,
    title: "Your place, kept",
    body: "A slender ribbon marks progress without rushing the reader.",
  },
  {
    art: <BreathingRoom />,
    title: "An unhurried rhythm",
    body: "Generous margins give stories and conversations room to breathe.",
  },
];

export default function DesignSystemPage() {
  return (
    <div className="mx-auto w-full max-w-6xl px-6 py-8">
      <header className="flex items-center gap-4 border-b border-border pb-5">
        <span className="flex items-center gap-1.5 font-serif text-lg font-semibold">
          <HugeiconsIcon icon={Bookmark01Icon} className="size-5" />
          bookfolk
        </span>
        <Eyebrow>/ Design explorations</Eyebrow>
      </header>

      <section className="mt-12 grid gap-8 md:grid-cols-[1fr_minmax(0,26rem)] md:items-end">
        <div>
          <Eyebrow>A design system for readers &amp; their people</Eyebrow>
          <h1 className="mt-3 text-5xl tracking-tight md:text-7xl">
            The Reading Room.
          </h1>
        </div>
        <div>
          <h2 className="font-sans font-semibold">Slow down. Settle in.</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            A quiet corner for curious people. Fresh white, peach and yellow,
            with a hint of sage and thoughtful library details.
          </p>
          <div className="mt-3 flex gap-2">
            <Badge>Calm</Badge>
            <Badge>Collected</Badge>
            <Badge variant="sage">Thoughtful</Badge>
          </div>
        </div>
      </section>

      <section className="mt-12 grid gap-8 lg:grid-cols-[20rem_1fr]">
        <Card className="space-y-8 self-start">
          <div>
            <div className="flex justify-between">
              <Eyebrow>01 / The palette</Eyebrow>
              <Eyebrow>6 colors</Eyebrow>
            </div>
            <ul className="mt-4 grid grid-cols-3 gap-x-3 gap-y-4">
              {PALETTE.map((color) => (
                <li key={color.name} className="text-xs">
                  <span
                    className={cn(
                      "block size-10 rounded-full border border-border",
                      color.className,
                    )}
                  />
                  <span className="mt-1.5 block">{color.name}</span>
                  <span className="block text-muted-foreground">
                    {color.hex}
                  </span>
                </li>
              ))}
            </ul>
          </div>

          <div className="border-t border-border pt-6">
            <Eyebrow>02 / The type</Eyebrow>
            <p className="mt-4 font-serif text-4xl leading-tight">
              Make room for a story.
            </p>
            <p className="mt-4 text-sm font-semibold">Lora + Fredoka</p>
            <p className="text-xs text-muted-foreground">
              Refined literary serif / rounded sans
            </p>
            <p className="mt-3 tracking-wider">Aa Bb Cc Dd Ee Ff Gg</p>
            <p className="text-sm tracking-wider text-muted-foreground">
              0123456789
            </p>
          </div>

          <div className="border-t border-border pt-6">
            <Eyebrow>03 / The little things</Eyebrow>
            <div className="mt-4 flex items-center gap-3">
              <Button size="lg" className="px-5">
                Join the club
                <HugeiconsIcon icon={ArrowRight02Icon} data-icon="inline-end" />
              </Button>
              <Button
                variant="outline"
                size="icon-lg"
                className="rounded-xl"
                aria-label="Save book"
              >
                <HugeiconsIcon icon={Bookmark01Icon} />
              </Button>
            </div>
            <div className="mt-4 flex gap-2">
              <Badge variant="sage" dot>
                Currently reading
              </Badge>
              <Badge>Fiction</Badge>
            </div>
            <p className="mt-4 text-xs text-muted-foreground">
              12px corners · 8pt spacing · Fine borders
            </p>
          </div>
        </Card>

        <div>
          <div className="flex justify-between">
            <Eyebrow>The system, in good company</Eyebrow>
            <Eyebrow className="flex items-center gap-1.5">
              <span className="size-1.5 rounded-full bg-ink" />
              Preview
            </Eyebrow>
          </div>

          <Card className="mt-3 overflow-hidden p-0">
            <nav className="flex items-center gap-8 border-b border-border px-8">
              <span className="flex items-center gap-1.5 py-5 font-serif text-xl font-semibold">
                <HugeiconsIcon icon={Bookmark01Icon} className="size-5" />
                bookfolk
              </span>
              <span className="border-b-2 border-ink py-5 text-sm font-medium">
                My club
              </span>
              <span className="text-sm text-muted-foreground">My shelf</span>
              <span className="text-sm text-muted-foreground">Discover</span>
              <span className="ml-auto flex items-center gap-4">
                <HugeiconsIcon icon={Notification01Icon} className="size-5" />
                <Avatar initials="MK" className="size-8 bg-butter" />
              </span>
            </nav>

            <div className="space-y-5 p-6">
              <div className="flex items-center justify-between gap-6 rounded-xl bg-paper p-8">
                <div>
                  <p className="text-xs font-medium">
                    ✳︎ Come in. Your place is saved.
                  </p>
                  <h2 className="mt-4 text-4xl leading-tight md:text-5xl">
                    A quieter kind
                    <br />
                    of connection.
                  </h2>
                  <p className="mt-4 text-sm text-muted-foreground">
                    A few good pages. A few good people.
                    <br />A place to share what stays with you.
                  </p>
                  <div className="mt-5 flex items-center gap-3">
                    <span className="flex -space-x-2">
                      {READERS.map((r) => (
                        <Avatar key={r.initials} {...r} />
                      ))}
                      <Avatar initials="+9" className="bg-background" />
                    </span>
                    <span className="text-xs text-muted-foreground">
                      Your kind of book people.
                    </span>
                  </div>
                </div>
                <HeroBook />
              </div>

              <div className="flex items-center gap-3 text-sm">
                <HugeiconsIcon icon={Leaf01Icon} className="size-4" />
                <span className="font-semibold">The Slow Reading Society</span>
                <span className="text-xs text-muted-foreground">
                  12 readers · one good book
                </span>
                <span className="ml-auto flex items-center gap-1 text-xs text-muted-foreground">
                  Club details
                  <HugeiconsIcon icon={ArrowRight02Icon} className="size-3.5" />
                </span>
              </div>

              <div className="grid gap-5 md:grid-cols-2">
                <Card size="compact">
                  <div className="flex justify-between">
                    <Eyebrow>On your nightstand</Eyebrow>
                    <HugeiconsIcon icon={Bookmark01Icon} className="size-4" />
                  </div>
                  <div className="mt-3 flex gap-4">
                    <TinyCover className="h-16 w-12 text-[10px]" />
                    <div className="min-w-0 flex-1">
                      <p className="font-serif text-xl">A Place to Begin</p>
                      <p className="text-xs text-muted-foreground">
                        Elena Reed
                      </p>
                      <p className="mt-2 text-[11px] text-muted-foreground">
                        Chapter 12 of 20 · You’re doing great
                      </p>
                      <div className="mt-2 flex items-center gap-3">
                        <Progress value={62} className="flex-1" />
                        <span className="text-[11px] text-muted-foreground">
                          62%
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="mt-4 flex items-center gap-2 border-t border-border pt-3 text-xs text-muted-foreground">
                    <HugeiconsIcon icon={Comment01Icon} className="size-4" />
                    What’s staying with you?
                    <HugeiconsIcon
                      icon={ArrowRight02Icon}
                      className="ml-auto size-4"
                    />
                  </div>
                </Card>

                <Card size="compact" tone="highlight" className="flex flex-col">
                  <div className="flex justify-between">
                    <Eyebrow className="text-foreground/70">
                      Our next get-together
                    </Eyebrow>
                    <HugeiconsIcon icon={Calendar03Icon} className="size-4" />
                  </div>
                  <p className="mt-3 font-serif text-2xl">
                    Let’s talk about it.
                  </p>
                  <p className="mt-2 text-xs font-semibold">Saturday, Dec 19</p>
                  <p className="text-[11px] text-foreground/70">
                    4:00 PM · The reading room
                  </p>
                  <div className="mt-auto flex items-center justify-between pt-4">
                    <span className="text-[11px] text-foreground/70">
                      7 of us are coming
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      className="rounded-md border-ink bg-background"
                    >
                      Count me in
                      <HugeiconsIcon icon={Add01Icon} data-icon="inline-end" />
                    </Button>
                  </div>
                </Card>
              </div>
            </div>
          </Card>
        </div>
      </section>

      <section className="mt-12">
        <Eyebrow>The details that make it bookfolk</Eyebrow>
        <div className="mt-4 grid gap-5 md:grid-cols-3">
          {DETAILS.map((d) => (
            <Card key={d.title} className="flex items-center gap-6">
              {d.art}
              <div>
                <p className="text-sm font-semibold">{d.title}</p>
                <p className="mt-2 text-xs text-muted-foreground">{d.body}</p>
              </div>
            </Card>
          ))}
        </div>
      </section>

      <footer className="mt-12 flex justify-between border-t border-border pt-6 text-xs text-muted-foreground">
        <span>
          For a smaller circle and the pleasure of reading at your own pace.
        </span>
        <Eyebrow>bookfolk ✳︎ Stories bring us together</Eyebrow>
      </footer>
    </div>
  );
}
