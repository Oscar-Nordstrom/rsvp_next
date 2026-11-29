"use server";

import { revalidatePath } from "next/cache";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isRsvpLocked } from "@/lib/wedding";
import { ALLERGY_OTHER_TAG, ALLERGY_TAGS, type AllergyTag } from "@/lib/types";
import { isPlausibleToken } from "@/lib/guests/token";
import { canAttempt, recordFailure } from "@/lib/rateLimit";

// Mirror the form's `maxLength`s so a crafted request can't store
// arbitrarily large text.
const MAX_NOTE_LENGTH = 500;
const MAX_ALLERGY_NOTE_LENGTH = 200;

function cleanText(value: FormDataEntryValue | null, maxLength: number) {
  if (typeof value !== "string") return null;
  const trimmed = value.trim().slice(0, maxLength).trim();
  return trimmed || null;
}

function isAllergyTag(value: string): value is AllergyTag {
  return (ALLERGY_TAGS as readonly string[]).includes(value);
}

export async function submitRsvp(formData: FormData) {
  if (isRsvpLocked()) {
    throw new Error("The RSVP deadline has passed");
  }

  const token = formData.get("token");
  const note = formData.get("note");
  const guestIds = formData.get("guestIds");

  if (typeof token !== "string" || !isPlausibleToken(token)) {
    throw new Error("Missing RSVP token");
  }
  if (typeof guestIds !== "string") {
    throw new Error("Missing guest list");
  }

  // Submitting is another way to probe for valid codes, so it shares the
  // wrong-code limit with the lookup form and the RSVP page.
  if (!(await canAttempt("invite"))) {
    throw new Error("Too many attempts");
  }

  const supabase = createSupabaseServerClient();

  // The token itself is the guest's credential: only someone with this
  // exact link can update this party, so matching on it is both the
  // lookup and the authorization check. We also only ever touch guest ids
  // that actually belong to this party, so a crafted guestIds field can't
  // reach into another party's guests.
  const { data: party, error: partyLookupError } = await supabase
    .from("parties")
    .select("id, transport, guests(id)")
    .eq("token", token)
    .maybeSingle();

  if (partyLookupError) {
    throw new Error(partyLookupError.message);
  }
  if (!party) {
    await recordFailure("invite");
    throw new Error("Could not find that invite");
  }

  const ownGuestIds = new Set(party.guests.map((g: { id: string }) => g.id));
  const submittedIds = [
    ...new Set(guestIds.split(",").filter((id) => ownGuestIds.has(id))),
  ];

  if (submittedIds.length === 0) {
    throw new Error("Missing RSVP answer");
  }

  const guestUpdates = submittedIds.map((id) => {
    const attendingRaw = formData.get(`attending__${id}`);
    if (attendingRaw !== "true" && attendingRaw !== "false") {
      throw new Error("Missing RSVP answer");
    }
    const attending = attendingRaw === "true";

    const tags = attending
      ? [
          ...new Set(
            formData
              .getAll(`allergyTags__${id}`)
              .filter(
                (value): value is AllergyTag =>
                  typeof value === "string" && isAllergyTag(value),
              ),
          ),
        ]
      : [];
    // The free-text field only exists in the form while "Annat" is ticked.
    const otherNote = tags.includes(ALLERGY_OTHER_TAG)
      ? cleanText(formData.get(`allergyOther__${id}`), MAX_ALLERGY_NOTE_LENGTH)
      : null;

    return {
      id,
      attending,
      allergy_tags: tags,
      allergy_note: otherNote,
    };
  });

  const partyFields = {
    note: cleanText(note, MAX_NOTE_LENGTH),
    // The transport question was removed from the form. Pass the stored
    // value straight through so resubmitting never erases an earlier answer.
    transport: party.transport as boolean | null,
  };

  // One transaction that locks the party row (see `submit_rsvp` in
  // supabase/schema.sql): if two people in the same party submit at once,
  // their saves run one after another instead of mixing both answers, and
  // a failure can't leave a half-saved RSVP behind.
  const { data: saved, error: rpcError } = await supabase.rpc("submit_rsvp", {
    p_token: token,
    p_guests: guestUpdates,
    p_note: partyFields.note,
    p_transport: partyFields.transport,
  });

  if (rpcError?.code === "PGRST202") {
    console.error(
      "submit_rsvp function missing: run supabase/schema.sql. Falling back to non-atomic save.",
    );
    await saveWithoutTransaction(supabase, party.id, guestUpdates, partyFields);
  } else if (rpcError) {
    throw new Error(rpcError.message);
  } else if (saved !== true) {
    // The party was deleted between the lookup above and the save.
    throw new Error("Could not find that invite");
  }

  revalidatePath(`/rsvp/${token}`);
}

// Pre-migration fallback: the same writes as `submit_rsvp`, but as separate
// requests with no transaction or lock.
async function saveWithoutTransaction(
  supabase: ReturnType<typeof createSupabaseServerClient>,
  partyId: string,
  guestUpdates: {
    id: string;
    attending: boolean;
    allergy_tags: AllergyTag[];
    allergy_note: string | null;
  }[],
  partyFields: { note: string | null; transport: boolean | null },
) {
  // Plain per-guest updates rather than upsert: these guest rows always
  // already exist (we only ever touch ids that belong to this party), and
  // upsert's INSERT ... ON CONFLICT DO UPDATE still validates NOT NULL
  // constraints (like `party_id`) on the full candidate row before it even
  // checks for a conflict, which we don't want to have to carry here.
  const results = await Promise.all(
    guestUpdates.map(({ id, ...fields }) =>
      supabase.from("guests").update(fields).eq("id", id).eq("party_id", partyId),
    ),
  );

  const guestsError = results.find((result) => result.error)?.error;
  if (guestsError) {
    throw new Error(guestsError.message);
  }

  const { error: partyError } = await supabase
    .from("parties")
    .update({ ...partyFields, responded_at: new Date().toISOString() })
    .eq("id", partyId);

  if (partyError) {
    throw new Error(partyError.message);
  }
}
