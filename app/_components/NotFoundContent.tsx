import Link from "next/link";
import { text } from "@/lib/wedding";

// The 404 message itself, without a frame: the invitation pages' 404 renders
// inside their shared layout (which already draws the frame), while the
// site-wide 404 wraps this in its own frame.
export default function NotFoundContent() {
  return (
    <main className="stagger flex flex-1 flex-col items-center justify-center gap-6 text-center">
      <div>
        <h1 className="font-display text-3xl font-semibold text-foreground">
          {text.notFound.title}
        </h1>
        <p className="mt-3 max-w-sm text-muted">{text.notFound.message}</p>
      </div>
      <Link href="/" className="text-foreground underline underline-offset-2">
        {text.notFound.home}
      </Link>
    </main>
  );
}
