import type { ReactNode } from "react";
import { TitlePlaque } from "@/components/ui/title-plaque";
import { cn } from "@/lib/utils";

// Frame for every signed-in page: top-left aligned next to the sidebar, one
// content width, and the same header (a centred, decorated title with its
// eyebrow, description, back link and actions) so pages line up as you move
// between them.
export function AppPage({
  eyebrow,
  title,
  description,
  actions,
  back,
  wide = false,
  framed = false,
  className,
  children,
}: {
  eyebrow?: ReactNode;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  /** Link back to the parent page, on the left of the header. */
  back?: ReactNode;
  /** Drop the reading-width cap and use the full width next to the sidebar. */
  wide?: boolean;
  /** Put the title in the ornate label frame instead of just the rules. */
  framed?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <main className="relative flex-1 px-6 py-8 md:px-12 md:py-10">
      {/* Back link and page actions get their own row above the title. Only
          on very wide screens, where there's room, do they move up beside
          it, at the top corners. */}
      {(back || actions) && (
        <div className="mb-6 flex items-start justify-between gap-4 2xl:pointer-events-none 2xl:absolute 2xl:inset-x-12 2xl:top-10 2xl:mb-0 2xl:*:pointer-events-auto">
          <div className="-ml-3">{back}</div>
          <div className="flex flex-wrap justify-end">{actions}</div>
        </div>
      )}
      <div className={cn("w-full", !wide && "max-w-3xl")}>
        <header
          className={cn(
            "flex flex-col items-center border-b border-border pb-6 text-center",
            (back || actions) && "2xl:px-28",
          )}
        >
          <h1 className="max-w-full text-4xl tracking-tight">
            <TitlePlaque title={title} eyebrow={eyebrow} framed={framed} />
          </h1>
          {description && (
            <p className="mt-4 text-sm text-muted-foreground">{description}</p>
          )}
        </header>
        <div className={cn("mt-8", className)}>{children}</div>
      </div>
    </main>
  );
}
