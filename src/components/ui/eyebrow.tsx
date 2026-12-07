import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

// The small uppercase label above titles and sections ("01 / THE PALETTE").
export function Eyebrow({ className, ...props }: ComponentProps<"p">) {
  return (
    <p
      className={cn(
        "text-[11px] font-medium tracking-[0.14em] text-muted-foreground uppercase",
        className,
      )}
      {...props}
    />
  );
}
