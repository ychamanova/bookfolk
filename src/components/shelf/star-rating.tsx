"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

const STARS = [1, 2, 3, 4, 5];

function Star({ filled, className }: { filled: boolean; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden
      className={cn(
        "size-5",
        filled ? "fill-amber-400 text-amber-500" : "fill-none text-border",
        className,
      )}
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinejoin="round"
    >
      <path d="M12 3.5l2.6 5.3 5.9.9-4.25 4.1 1 5.85L12 16.9l-5.25 2.75 1-5.85L3.5 9.7l5.9-.9z" />
    </svg>
  );
}

// Read-only stars, always five, for cards and summaries.
export function StarDisplay({
  rating,
  className,
}: {
  rating: number;
  className?: string;
}) {
  return (
    <span
      role="img"
      aria-label={`Rated ${rating} out of 5`}
      className={cn("inline-flex", className)}
    >
      {STARS.map((value) => (
        <Star key={value} filled={value <= rating} className="size-3.5" />
      ))}
    </span>
  );
}

// A 5-star picker backed by radio inputs, so it submits with the form and
// works with arrow keys. Hover previews; clicking the current rating clears it.
export function StarRatingInput({
  name,
  defaultValue,
  onValueChange,
}: {
  name: string;
  defaultValue: number | null;
  /** Called after the rating changes, including when it's cleared. */
  onValueChange?: () => void;
}) {
  const [rating, setRating] = useState(defaultValue);
  const [hover, setHover] = useState<number | null>(null);
  const shown = hover ?? rating ?? 0;

  return (
    <fieldset>
      <legend className="text-sm font-medium">Your rating</legend>
      <div className="mt-2 flex items-center gap-3">
        <div className="flex">
          {STARS.map((value) => (
            <label
              key={value}
              onMouseEnter={() => setHover(value)}
              onMouseLeave={() => setHover(null)}
              className="cursor-pointer rounded p-0.5 has-focus-visible:ring-2 has-focus-visible:ring-ring"
            >
              <input
                type="radio"
                name={name}
                value={value}
                checked={rating === value}
                onChange={() => setRating(value)}
                onClick={() => {
                  if (rating === value) {
                    setRating(null);
                    onValueChange?.();
                  }
                }}
                className="sr-only"
              />
              <Star filled={value <= shown} />
              <span className="sr-only">
                {value} {value === 1 ? "star" : "stars"}
              </span>
            </label>
          ))}
        </div>
        {/* Submits an empty rating when none is picked. */}
        {rating === null && <input type="hidden" name={name} value="" />}
        <span className="text-xs text-muted-foreground">
          {rating ? `${rating} of 5` : "Not rated"}
        </span>
      </div>
    </fieldset>
  );
}
