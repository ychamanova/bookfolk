import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

// A fine-press title block: the eyebrow (an author, a page's kicker) set between hairline rules
// that end in small dots, the title below, and a geometric divider with a
// row of dots underneath. Drawn in the ink colour so it follows the theme.

function Rule({ flip = false }: { flip?: boolean }) {
  return (
    <svg
      viewBox="0 0 80 8"
      fill="none"
      stroke="currentColor"
      aria-hidden
      className={cn(
        "h-2 w-12 shrink-0 opacity-40 sm:w-20",
        flip && "-scale-x-100",
      )}
    >
      <path d="M0 4 H66" strokeWidth="1" />
      <path d="M73 1 L76 4 L73 7 L70 4Z" fill="currentColor" stroke="none" />
    </svg>
  );
}

function Divider() {
  return (
    <svg
      viewBox="0 0 200 14"
      fill="none"
      stroke="currentColor"
      aria-hidden
      className="mx-auto h-3.5 w-48 opacity-40"
    >
      <path d="M0 7 H78 M122 7 H200" strokeWidth="1" />
      <path d="M10 4 H70 M130 4 H190" strokeWidth="0.6" />
      <circle cx="88" cy="7" r="1.8" fill="currentColor" stroke="none" />
      <path d="M100 3.5 L103.5 7 L100 10.5 L96.5 7Z" strokeWidth="0.9" />
      <circle cx="112" cy="7" r="1.8" fill="currentColor" stroke="none" />
    </svg>
  );
}

// A label-shaped outline: a wide band with a narrower tab rising above and
// below, joined by concave curves, with notched corners, gently bowed sides
// and a fainter inner line. Stretches to fit; strokes stay hairline. The
// curls are separate fixed-size pieces so they never stretch.
function Frame() {
  return (
    <svg
      viewBox="0 0 400 120"
      preserveAspectRatio="none"
      fill="none"
      stroke="currentColor"
      aria-hidden
      className="pointer-events-none absolute inset-0 h-full w-full overflow-visible drop-shadow-[0_0_12px_rgb(0_0_0/0.45)]"
    >
      <path
        d="M70 1 H330 C342 1 346 22 366 22 H391 A8 8 0 0 0 399 30 C394 50 404 70 399 90 A8 8 0 0 0 391 98 H366 C346 98 342 119 330 119 H70 C58 119 54 98 34 98 H9 A8 8 0 0 0 1 90 C6 70 -4 50 1 30 A8 8 0 0 0 9 22 H34 C54 22 58 1 70 1Z"
        strokeWidth="1"
        fill="var(--meadow)"
        fillOpacity="0.8"
        vectorEffect="non-scaling-stroke"
      />
      <path
        d="M74 6 H326 C337 6 341 27 362 27 H388 A6 6 0 0 0 394 33 C389 53 399 67 394 87 A6 6 0 0 0 388 93 H362 C341 93 337 114 326 114 H74 C63 114 59 93 38 93 H12 A6 6 0 0 0 6 87 C11 67 1 53 6 33 A6 6 0 0 0 12 27 H38 C59 27 63 6 74 6Z"
        strokeWidth="0.6"
        strokeOpacity="0.7"
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  );
}

const ornament = "pointer-events-none absolute fill-none stroke-current";

// Two tendrils curling out from a corner of the band.
function CornerCurl({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      strokeWidth="1"
      strokeLinecap="round"
      aria-hidden
      className={cn(ornament, "size-6 -translate-1/2", className)}
    >
      <path d="M12 12 C7 12 2 9 2 5 C2 2 5 1 7 2.5 C8.5 4 7 6 5 5.4" />
      <path d="M12 12 C12 16 9 19 6 18 C4 17.5 4 15 6 15" />
      <circle cx="12" cy="12" r="1.2" className="fill-current stroke-none" />
    </svg>
  );
}

// A pair of scrolls and a leaf sprouting from the middle of each side.
function SideScroll({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      strokeWidth="1"
      strokeLinecap="round"
      aria-hidden
      className={cn(ornament, "h-8 w-8 -translate-1/2", className)}
    >
      <path d="M16 16 C10 16 5 12 5 8 C5 5 8 4 9.5 6 C10.5 7.5 9 9 7.6 8.2" />
      <path d="M16 16 C10 16 5 20 5 24 C5 27 8 28 9.5 26 C10.5 24.5 9 23 7.6 23.8" />
      <path
        d="M16 16 Q11 14 8 16 Q11 18 16 16Z"
        className="fill-current stroke-none"
      />
    </svg>
  );
}

// Twin curls sitting on top of the tab (flipped for the bottom).
function TabCurls({ className }: { className: string }) {
  return (
    <svg
      viewBox="0 0 40 14"
      strokeWidth="1"
      strokeLinecap="round"
      aria-hidden
      className={cn(ornament, "h-3.5 w-10 -translate-x-1/2", className)}
    >
      <path d="M20 13 C16 13 12 10 12 7 C12 4.5 15 4 16 6 C16.6 7.2 15.4 8 14.6 7.2" />
      <path d="M20 13 C24 13 28 10 28 7 C28 4.5 25 4 24 6 C23.4 7.2 24.6 8 25.4 7.2" />
      <path d="M20 13 V9" />
      <circle cx="20" cy="7.5" r="1.2" className="fill-current stroke-none" />
    </svg>
  );
}

export function TitlePlaque({
  title,
  eyebrow,
  framed = false,
  className,
}: {
  title: ReactNode;
  eyebrow?: ReactNode;
  /** Set the title inside the ornate label frame (used on a book's page). */
  framed?: boolean;
  className?: string;
}) {
  return (
    <span
      className={cn(
        "relative isolate mx-auto flex w-fit max-w-full flex-col items-center gap-3 text-center text-ink",
        framed && "px-10 py-7 sm:px-14",
        className,
      )}
    >
      {framed && (
        <span aria-hidden className="absolute inset-0 -z-10 opacity-40">
          <Frame />
          <CornerCurl className="top-[18.3%] left-0" />
          <CornerCurl className="top-[18.3%] left-full -scale-x-100" />
          <CornerCurl className="top-[81.7%] left-0 -scale-y-100" />
          <CornerCurl className="top-[81.7%] left-full -scale-100" />
          <SideScroll className="top-1/2 left-0" />
          <SideScroll className="top-1/2 left-full -scale-x-100" />
          <TabCurls className="bottom-full left-1/2" />
          <TabCurls className="top-full left-1/2 -scale-y-100" />
        </span>
      )}
      {eyebrow && (
        <span className="flex items-center gap-3">
          <Rule flip />
          <span className="font-sans text-[11px] font-medium tracking-[0.24em] text-muted-foreground uppercase">
            {eyebrow}
          </span>
          <Rule />
        </span>
      )}
      <span className="wrap-break-word text-foreground">{title}</span>
      <Divider />
    </span>
  );
}
