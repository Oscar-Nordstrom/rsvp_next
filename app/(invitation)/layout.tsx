import type { ReactNode } from "react";
import FloralFrame from "@/app/_components/FloralCorners";

// The home page and the RSVP page share one frame. Because a layout persists
// across navigations, the card isn't torn down and rebuilt when a guest
// enters their code — it stays on screen and smoothly unfolds to the RSVP
// page's size (see the view transitions in FloralFrame and globals.css).
export default function InvitationLayout({ children }: { children: ReactNode }) {
  return <FloralFrame>{children}</FloralFrame>;
}
