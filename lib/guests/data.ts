import "server-only";
import { cache } from "react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Party } from "@/lib/types";

// Cached per-request: the Supabase client isn't the built-in fetch(), so
// Next won't dedupe repeat reads on its own. Without this, the party row
// can be read more than once in a single request and — if it changes
// mid-request (e.g. right as a guest submits) — the two reads disagree,
// producing a hydration mismatch on values derived from `attending`.
export const getPartyByToken = cache(async (token: string) => {
  const supabase = createSupabaseServerClient();
  const { data: party, error } = await supabase
    .from("parties")
    .select(
      "id, token, note, transport, responded_at, guests(id, name, attending, allergy_tags, allergy_note)",
    )
    .eq("token", token)
    // Embedded rows have no guaranteed order. Without this, Postgres tends to
    // return them in physical order, which shifts every time a guest row is
    // updated — so the greeting name and form order could change after an RSVP.
    .order("created_at", { referencedTable: "guests", ascending: true })
    .order("id", { referencedTable: "guests", ascending: true })
    .maybeSingle();

  // A real database/network failure must surface as an error, not be
  // mistaken for "no such invite" (which would show the guest a 404).
  if (error) {
    throw new Error(error.message);
  }

  return party as Party | null;
});
