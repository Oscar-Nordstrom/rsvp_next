import FloralFrame from "@/app/_components/FloralCorners";
import NotFoundContent from "@/app/_components/NotFoundContent";

// Shown for any unknown URL outside the invitation pages, instead of Next's
// default English 404 page.
export default function NotFound() {
  return (
    <FloralFrame>
      <NotFoundContent />
    </FloralFrame>
  );
}
