import type { ReactNode } from "react";
import { Eyebrow } from "@/components/ui/eyebrow";
import { cn } from "@/lib/utils";

// Frame for every signed-in page: top-left aligned next to the sidebar, one
// content width, and the same header (eyebrow, serif title, description,
// actions) so pages line up as you move between them.
export function AppPage({
  eyebrow,
  title,
  description,
  actions,
  className,
  children,
}: {
  eyebrow?: string;
  title: ReactNode;
  description?: ReactNode;
  actions?: ReactNode;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <main className="flex-1 px-6 py-8 md:px-12 md:py-10">
      <div className="w-full max-w-3xl">
        <header className="flex items-start justify-between gap-4 border-b border-border pb-6">
          <div className="min-w-0">
            {eyebrow && <Eyebrow>{eyebrow}</Eyebrow>}
            <h1
              className={cn(
                "wrap-break-word text-4xl tracking-tight",
                eyebrow && "mt-2",
              )}
            >
              {title}
            </h1>
            {description && (
              <p className="mt-2 text-sm text-muted-foreground">
                {description}
              </p>
            )}
          </div>
          {actions && <div className="shrink-0">{actions}</div>}
        </header>
        <div className={cn("mt-8", className)}>{children}</div>
      </div>
    </main>
  );
}
