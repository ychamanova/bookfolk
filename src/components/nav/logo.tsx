import Link from "next/link";
import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

// The bookfolk wordmark, shared by the public nav bar and the signed-in sidebar.
export function Logo({
  className,
  ...props
}: Omit<ComponentProps<typeof Link>, "href" | "children">) {
  return (
    <Link
      href="/"
      className={cn(
        "w-fit rounded-md font-serif text-2xl font-semibold tracking-tight text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring",
        className,
      )}
      {...props}
    >
      bookfolk.
    </Link>
  );
}
