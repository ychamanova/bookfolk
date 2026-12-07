import { cva, type VariantProps } from "class-variance-authority";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

const cardVariants = cva("border border-border bg-card text-card-foreground", {
  variants: {
    size: {
      default: "rounded-2xl p-8",
      compact: "rounded-xl p-5",
    },
    tone: {
      default: "",
      // Butter yellow for things that ask for attention: an open poll, a
      // takeaway, the next get-together.
      highlight: "border-butter bg-butter",
    },
  },
  defaultVariants: { size: "default", tone: "default" },
});

function Card({
  className,
  size,
  tone,
  ...props
}: ComponentProps<"div"> & VariantProps<typeof cardVariants>) {
  return (
    <div
      data-slot="card"
      className={cn(cardVariants({ size, tone }), className)}
      {...props}
    />
  );
}

export { Card };
