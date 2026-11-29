import { text, weddingDetails } from "@/lib/wedding";

// Content of the "Detaljer & schema" popup: a labelled list of practical
// details, then the day's schedule as a timeline, so headings and the
// information under them are easy to tell apart at a glance.
export default function WeddingDetails() {
  const details: [label: string, value: string][] = [
    [text.rsvp.dateLabel, weddingDetails.datum],
    [text.rsvp.dressCodeLabel, weddingDetails.tema],
    [text.rsvp.childrenLabel, weddingDetails.children],
    [text.rsvp.giftLabel, weddingDetails.gift],
  ];

  return (
    <div className="flex flex-col gap-7">
      <section>
        <SectionHeading>{text.rsvp.detailsSectionLabel}</SectionHeading>
        <dl className="mt-3 divide-y divide-border border-y border-border">
          {details.map(([label, value]) => (
            <div
              key={label}
              className="grid grid-cols-[5.5rem_1fr] gap-x-4 py-3"
            >
              <dt className="pt-0.5 text-[11px] font-semibold uppercase tracking-[0.14em] text-subtle">
                {label}
              </dt>
              <dd className="text-foreground">{value}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section>
        <SectionHeading>{text.rsvp.scheduleLabel}</SectionHeading>
        <ol className="mt-4">
          {weddingDetails.schema.map((stop, index) => {
            const isLast = index === weddingDetails.schema.length - 1;
            return (
              <li key={index} className="grid grid-cols-[3.5rem_1fr] gap-x-3">
                <div className="font-display text-lg leading-6 font-semibold text-foreground">
                  {stop.tid}
                </div>
                {/* The dot marks the stop; a gold line runs from this dot's
                    centre to the next one's (none after the last stop). */}
                <div className={`relative pl-5 ${isLast ? "" : "pb-6"}`}>
                  {!isLast && (
                    <span
                      aria-hidden
                      className="absolute top-3 -bottom-3 left-0 w-px bg-gold/50"
                    />
                  )}
                  <span
                    aria-hidden
                    className="absolute top-[7px] -left-[4.5px] h-2.5 w-2.5 rounded-full border-2 border-gold bg-surface"
                  />
                  <div className="leading-6 font-medium text-foreground">
                    {stop.plats}
                  </div>
                  <p className="mt-0.5 text-muted">{stop.beskrivning}</p>
                  {"adress" in stop && stop.adress && (
                    <p className="mt-1.5 text-xs text-subtle">{stop.adress}</p>
                  )}
                  {"länk" in stop && stop.länk && (
                    <a
                      href={stop.länk}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-1.5 inline-flex items-center gap-1 text-xs font-medium text-foreground underline underline-offset-2 transition-colors hover:text-gold"
                    >
                      {text.rsvp.showOnMap}
                      <span aria-hidden>↗</span>
                    </a>
                  )}
                </div>
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}

function SectionHeading({ children }: { children: string }) {
  return (
    <h3 className="font-display text-xl font-semibold text-foreground">
      {children}
    </h3>
  );
}
