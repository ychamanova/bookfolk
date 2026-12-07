import { cn } from "@/lib/utils";

// A slim sage progress line, like a ribbon marking your place.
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
      className={cn("h-1 rounded-full bg-muted", className)}
    >
      <div
        className="h-full rounded-full bg-sage-deep"
        style={{ width: `${value}%` }}
      />
    </div>
  );
}
