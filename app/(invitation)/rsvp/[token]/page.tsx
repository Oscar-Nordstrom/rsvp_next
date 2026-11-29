import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { weddingDetails, isRsvpLocked, DeadlineSentence, text } from "@/lib/wedding";
import { getPartyByToken } from "@/lib/guests/data";
import { submitRsvp } from "./actions";
import RsvpForm from "./RsvpForm";
import InfoButton from "@/app/_components/InfoButton";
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

        <div className="flex flex-wrap gap-3 text-sm">
          <InfoButton label={text.rsvp.detailsButton} title={text.rsvp.detailsTitle}>
            {[
              [text.rsvp.dateLabel, weddingDetails.datum],
              [text.rsvp.dressCodeLabel, weddingDetails.tema],
              [text.rsvp.childrenLabel, weddingDetails.children],
              [text.rsvp.giftLabel, weddingDetails.gift],
              [text.rsvp.speachLabel, weddingDetails.speach],
            ].map(([label, value]) => (
              <div key={label}>
                <div className="font-medium text-foreground">{label}</div>
                <div className="text-muted">{value}</div>
              </div>
            ))}
            <div className="flex flex-col gap-3">
              <div className="font-medium text-foreground">{text.rsvp.scheduleLabel}</div>
              {weddingDetails.schema.map((stop, index) => (
                <div key={index}>
                  <div className="font-medium text-foreground">
                    {stop.tid} · {stop.plats}
                  </div>
                  <div className="text-muted">{stop.beskrivning}</div>
                  {"adress" in stop && stop.adress && (
                    <div className="text-muted">{stop.adress}</div>
                  )}
                  {"länk" in stop && stop.länk && (
                    <a
                      href={stop.länk}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-foreground underline underline-offset-2"
                    >
                      {text.rsvp.showOnMap}
                    </a>
                  )}
                </div>
              ))}
            </div>
          </InfoButton>
        </div>

        <RsvpForm
          token={token}
          guests={party.guests}
          defaultNote={party.note}
          defaultTransport={party.transport}
          locked={locked}
          action={submitRsvp}
        />

        {hasResponded && (
          <div className="rounded-xl border border-border bg-surface-hover p-4">
            <p className="text-lg font-semibold text-foreground">{text.rsvp.summaryTitle}</p>
            <ul className="mt-1 flex flex-col gap-0.5">
              {party.guests.map((guest) => (
                <li key={guest.id} className="text-sm text-muted">
                  {guest.name}: {guestStatus(guest.attending)}
                </li>
              ))}
            </ul>
            {party.transport !== null && (
              <p className="mt-1 text-sm text-muted">
                {text.rsvp.transportLabel}: {party.transport ? text.rsvp.yes : text.rsvp.no}
              </p>
            )}
            <p className="mt-2 text-sm text-muted">
              {locked
                ? text.rsvp.lockedAfterAnswer
                : text.rsvp.canChangeAnswer}
            </p>
          </div>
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
