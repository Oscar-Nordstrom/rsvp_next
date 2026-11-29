import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { isRsvpLocked, DeadlineSentence, text } from "@/lib/wedding";
import { getPartyByToken } from "@/lib/guests/data";
import { submitRsvp } from "./actions";
import RsvpForm from "./RsvpForm";
import InfoButton from "@/app/_components/InfoButton";
import WeddingDetails from "@/app/_components/WeddingDetails";
import PageTransition from "@/app/_components/PageTransition";
import { isPlausibleToken } from "@/lib/guests/token";
import { canAttempt, recordFailure } from "@/lib/rateLimit";

// Personal invite pages (names, answers) must never end up in search results.
export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function RsvpPage({
  params,
}: {
  params: Promise<{ token: string }>;
}) {
  const { token } = await params;

  // The URL is just as good a way to guess codes as the form on the home
  // page, so it shares the same limit on wrong codes.
  if (!isPlausibleToken(token) || !(await canAttempt("invite"))) {
    notFound();
  }

  const party = await getPartyByToken(token);

  if (!party) {
    await recordFailure("invite");
    notFound();
  }

  const hasResponded = party.responded_at !== null;
  const locked = isRsvpLocked();
  const firstName = party.guests[0]?.name ?? "";

  function guestStatus(attending: boolean | null) {
    if (attending === null) return text.rsvp.noAnswer;
    return attending ? text.rsvp.attending : text.rsvp.notAttending;
  }

  return (
    <PageTransition>
      <main className="stagger flex flex-1 flex-col justify-center gap-8">
        <div>
          <h1 className="font-display text-3xl font-semibold text-foreground">
            {text.rsvp.greeting(firstName)}
          </h1>
          <p className="mt-1 text-muted">
            {text.rsvp.welcome}
          </p>
          <p className="mt-1 text-bold underline">
            {DeadlineSentence}
          </p>
        </div>

        <div>
          <InfoButton
            label={text.rsvp.detailsButton}
            description={text.rsvp.detailsButtonDescription}
            title={text.rsvp.detailsTitle}
          >
            <WeddingDetails />
          </InfoButton>
        </div>

        <RsvpForm
          token={token}
          guests={party.guests}
          defaultNote={party.note}
          locked={locked}
          action={submitRsvp}
        />

        {hasResponded && (
          // Same card and row style as the guest cards and the details
          // popup, so the confirmation reads as part of the invitation.
          <section className="rounded-xl border border-border p-4">
            <h2 className="font-display text-lg font-semibold text-foreground">
              {text.rsvp.summaryTitle}
            </h2>
            <dl className="mt-3 divide-y divide-border border-y border-border">
              {party.guests.map((guest) => (
                <div
                  key={guest.id}
                  className="flex items-baseline justify-between gap-4 py-2.5"
                >
                  <dt className="text-foreground">{guest.name}</dt>
                  <dd className="text-right text-sm text-muted">
                    {guestStatus(guest.attending)}
                  </dd>
                </div>
              ))}
            </dl>
            <p className="mt-3 text-sm text-subtle">
              {locked
                ? text.rsvp.lockedAfterAnswer
                : text.rsvp.canChangeAnswer}
            </p>
          </section>
        )}

        {!hasResponded && locked && (
          <p className="text-sm text-subtle">
            {text.rsvp.lockedNoAnswer}
          </p>
        )}
      </main>
    </PageTransition>
  );
}
