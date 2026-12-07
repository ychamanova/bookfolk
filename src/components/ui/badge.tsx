import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium whitespace-nowrap",
  {
    variants: {
      variant: {
        outline: "border-border bg-background text-foreground",
        sage: "border-transparent bg-sage/30 text-foreground",
        peach: "border-transparent bg-peach/60 text-foreground",
        butter: "border-transparent bg-butter text-foreground",
      },
    },
    defaultVariants: { variant: "outline" },
  },
);

function Badge({
  className,
  variant,
  dot = false,
  children,
  ...props
}: ComponentProps<"span"> &
  VariantProps<typeof badgeVariants> & {
    /** Leading status dot, e.g. "Currently reading". */
    dot?: boolean;
  }) {
  return (
    <span
      data-slot="badge"
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    >
      {dot && (
        <span aria-hidden className="size-1.5 rounded-full bg-sage-deep" />
      )}
      {children}
    </span>
  );
}

export { Badge, badgeVariants };
