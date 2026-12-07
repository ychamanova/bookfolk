import { cn } from "@/lib/utils";

// A hairline rule with a darker stretch marking how far you've read.
export function Progress({
  value,
  label = "Reading progress",
  className,
}: {
  /** 0–100 */
  value: number;
  label?: string;
  className?: string;
}) {
  return (
    <div
      role="progressbar"
      aria-valuenow={value}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-label={label}
      className={cn("h-px bg-border", className)}
    >
      <div className="h-full bg-foreground/60" style={{ width: `${value}%` }} />
    </div>
  );
}
