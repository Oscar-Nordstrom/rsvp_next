// ============================================================================
// ✏️  SISTA SVARSDAG — ändra bara här.
//
// Skriv datumet som "ÅÅÅÅ-MM-DD". Gästerna kan svara hela den dagen; svaren
// stängs automatiskt vid midnatt svensk tid (sommar- och vintertid hanteras
// av sig själv). Datumet på sidan och i alla texter uppdateras automatiskt.
// ============================================================================
export const RSVP_LAST_DAY = "2027-04-15";

const TIME_ZONE = "Europe/Stockholm";

// Turns "ÅÅÅÅ-MM-DD" into the last millisecond of that day in Swedish time.
// (A bare `new Date("2027-05-05")` would be UTC midnight — 01:00 or 02:00 on
// the deadline day in Sweden — locking guests out of the day we promise.)
function endOfDayInSweden(day: string) {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(day);
  const [y, m, d] = match ? match.slice(1).map(Number) : [];
  const check = match && new Date(Date.UTC(y, m - 1, d));
  if (!check || check.getUTCMonth() !== m - 1 || check.getUTCDate() !== d) {
    // Fails the build instead of silently using a wrong deadline.
    throw new Error(`RSVP_LAST_DAY must be a real date like "2027-05-05", got "${day}"`);
  }

  // Midnight starting the *next* day, as if it were UTC, then shifted by
  // Sweden's UTC offset at that moment (+1h in winter, +2h in summer).
  const nextMidnightAsUtc = Date.UTC(y, m - 1, d + 1);
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat("en-US", {
      timeZone: TIME_ZONE,
      hourCycle: "h23",
      year: "numeric",
      month: "numeric",
      day: "numeric",
      hour: "numeric",
      minute: "numeric",
    })
      .formatToParts(new Date(nextMidnightAsUtc))
      .map((p) => [p.type, Number(p.value)]),
  );
  const swedishWallClockAsUtc = Date.UTC(
    parts.year,
    parts.month - 1,
    parts.day,
    parts.hour,
    parts.minute,
  );
  const offset = swedishWallClockAsUtc - nextMidnightAsUtc;
  return new Date(nextMidnightAsUtc - offset - 1);
}

export const Deadline = endOfDayInSweden(RSVP_LAST_DAY);
// Pinned to Swedish time so the server (often UTC) and every visitor's
// browser render the same date.
export const DeadlineString = Deadline.toLocaleDateString("sv-SE", {
  weekday: "long",
  year: "numeric",
  month: "long",
  day: "numeric",
  timeZone: TIME_ZONE,
});

export const weddingDetails = {
  datum: "Lördag, 5 Juni 2027",
  rsvpDeadlineDisplay: DeadlineString,
  schema: [
    {
      plats: "Kyrkan",
      beskrivning: "Vigseln äger rum i Sollentuna kyrka.",
      tid: "16:00",
      adress: "Kyrkvägen 2, 192 72 Sollentuna",
      länk: "https://maps.app.goo.gl/FLwZ5ib6pv8jV2HW9",
    },
    {
      plats: "Fest",
      beskrivning: "Därefter fortsätter firandet med mingel, middag, och fest på Steninge bruk",
      tid: "17:30",
      adress: "Steninge slottsväg 141, Marsta, SE 195 91",
      länk: "https://maps.app.goo.gl/tmmLui74PZrR5wTM6",
    },
    {
      plats: "Hemfärd",
      beskrivning: "Festen avslutas",
      tid: "01:00"
    }
  ],
  tema: "Fri klädsel",
  children: "Barn är välkomna!",
  gift: "Om ni vill ge oss en gåva så är vi glada för ett bidrag till vår bröllopsresa.",
};


export const DeadlineSentence = `Sista svarsdatum är ${DeadlineString}.`;

export const text = {
  metadata: {
    title: "RSVP",
    description: "Let us know if you can make it!",
  },
  home: {
    title: "Oscar & Afrodite 2027",
    intro:
      "Använd din personliga kod för svara på inbjudan och se mer information om bröllopet.",
    codePlaceholder: "Din kod",
    submit: "Hitta min inbjudan",
    notFound: "Vi kunde inte hitta någon inbjudan med den koden.",
    tooManyAttempts: "För många försök. Vänta en stund och försök igen.",
  },
  rsvp: {
    greeting: (name: string) => `Hej ${name}!`,
    welcome: "Välkommen till vår bröllopsfest! Vi ser fram emot att fira med dig.",
    detailsButton: "Detaljer & schema",
    detailsButtonDescription: "Datum, klädkod, schema och adresser",
    detailsTitle: "Detaljer & schema",
    dateLabel: "Datum",
    dressCodeLabel: "Klädkod",
    childrenLabel: "Barn",
    giftLabel: "Gåva",
    detailsSectionLabel: "Detaljer",
    scheduleLabel: "Schema",
    showOnMap: "Visa på karta",
    close: "Stäng",
    summaryTitle: "Svar",
    noAnswer: "Inget svar än",
    attending: "Kommer ✅",
    notAttending: "Kommer inte ❌",
    canChangeAnswer: `Du kan ändra ditt svar fram till ${DeadlineString} genom att skicka in formuläret igen.`,
    lockedAfterAnswer:
      "Svarsperioden har stängt. Kontakta oss direkt om du behöver ändra ditt svar.",
    lockedNoAnswer:
      "Svarsperioden har stängt. Kontakta oss direkt om du behöver svara.",
  },
  notFound: {
    title: "Sidan hittades inte",
    message: "Kontrollera länken eller ange din kod på startsidan.",
    home: "Till startsidan",
  },
  error: {
    title: "Något gick fel",
    message:
      "Vi kunde inte slutföra det just nu. Försök igen om en liten stund.",
    retry: "Försök igen",
  },
  form: {
    attendingYes: "Ja, kommer!",
    attendingNo: "Kan inte komma",
    allergiesLabel: "Allergier/Avvikelser",
    allergyOtherPlaceholder: "Beskriv allergin...",
    noteLabel: "Meddelande (frånvarande gäster, övrigt etc.)",
    notePlaceholder: "Skriv ett meddelande till oss...",
    submit: "Skicka",
  },
};

export function isRsvpLocked() {
  return Date.now() > Deadline.getTime();
}
