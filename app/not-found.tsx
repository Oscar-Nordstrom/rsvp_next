import Link from "next/link";
import FloralFrame from "@/app/_components/FloralCorners";
import { text } from "@/lib/wedding";

// Shown for a mistyped invite link (and any other unknown URL) instead of
// Next's default English 404 page.
export default function NotFound() {
  return (
    <FloralFrame>
      <main className="flex flex-1 flex-col items-center justify-center gap-6 text-center">
        <div>
          <h1 className="font-display text-3xl font-semibold text-foreground">
            {text.notFound.title}
          </h1>
          <p className="mt-3 max-w-sm text-muted">{text.notFound.message}</p>
        </div>
        <Link
          href="/"
          className="text-foreground underline underline-offset-2"
        >
          {text.notFound.home}
        </Link>
      </main>
    </FloralFrame>
  );
}
