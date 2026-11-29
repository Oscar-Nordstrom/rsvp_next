import { ViewTransition, type ReactNode } from "react";

// Wraps a page's content so that, when navigating between pages that share
// the invitation frame, the old content blurs away and the new content
// rises in once the card has finished unfolding (CSS in globals.css).
// `default="none"` keeps it still for everything else, like form updates.
export default function PageTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter="page-enter" exit="page-exit" default="none">
      {children}
    </ViewTransition>
  );
}
