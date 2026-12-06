"use client";

import { useEffect } from "react";

// Shows a one-time notice, then removes its query parameter so a refresh or a
// shared link doesn't repeat it.
export function ClearParamNotice({
  param,
  children,
}: {
  param: string;
  children: React.ReactNode;
}) {
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.has(param)) {
      url.searchParams.delete(param);
      window.history.replaceState(window.history.state, "", url);
    }
  }, [param]);
  return (
    <p
      role="status"
      className="rounded-lg border border-border bg-secondary px-3 py-2 text-sm"
    >
      {children}
    </p>
  );
}
