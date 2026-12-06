import Image from "next/image";
import { coverUrl } from "@/lib/polls/constants";
import { cn } from "@/lib/utils";

export function BookCover({
  coverId,
  title,
  size = "sm",
}: {
  coverId: number | null;
  title: string;
  size?: "sm" | "md" | "lg";
}) {
  const dimensions = {
    sm: { width: 28, height: 42, className: "h-[42px] w-7" },
    md: { width: 48, height: 72, className: "h-18 w-12" },
    lg: { width: 96, height: 144, className: "h-36 w-24" },
  }[size];
  if (!coverId) {
    return (
      <span
        aria-hidden
        className={cn(
          "shrink-0 rounded-sm bg-muted ring-1 ring-border",
          dimensions.className,
        )}
      />
    );
  }
  return (
    <Image
      src={coverUrl(coverId, size === "lg" ? "L" : "M")}
      alt={size === "sm" ? "" : `Cover of ${title}`}
      width={dimensions.width}
      height={dimensions.height}
      className={cn(
        "shrink-0 rounded-sm object-cover ring-1 ring-border",
        dimensions.className,
      )}
    />
  );
}
