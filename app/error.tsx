"use client";

import { useEffect } from "react";
import Button from "@/app/_components/Button";
import FloralFrame from "@/app/_components/FloralCorners";
import { text } from "@/lib/wedding";

// Catches errors thrown while rendering a page or running a form action
// (e.g. a database hiccup, or an RSVP sent just after the deadline) so
// visitors get a friendly message and a retry instead of a blank crash page.
export default function Error({
  error,
  retry,
}: {
  error: Error & { digest?: string };
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <FloralFrame>
      <main className="stagger flex flex-1 flex-col items-center justify-center gap-6 text-center">
        <div>
          <h1 className="font-display text-3xl font-semibold text-foreground">
            {text.error.title}
          </h1>
          <p className="mt-3 max-w-sm text-muted">{text.error.message}</p>
        </div>
        <Button type="button" onClick={() => retry()}>
          {text.error.retry}
        </Button>
      </main>
    </FloralFrame>
  );
}
