import NotFoundContent from "@/app/_components/NotFoundContent";
import PageTransition from "@/app/_components/PageTransition";

// A mistyped invite link (/rsvp/<wrong code>) lands here. It renders inside
// the invitation layout, which already provides the frame.
export default function InvitationNotFound() {
  return (
    <PageTransition>
      <NotFoundContent />
    </PageTransition>
  );
}
