"use server";

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";

// Invite codes are only ever letters and digits. Rejecting anything else up
// front matters because `ilike` treats `%` and `_` (and PostgREST's `*`) as
// wildcards — without this, typing e.g. "A%" would match, and open, some
// other party's invite.
const TOKEN_PATTERN = /^[0-9A-Za-z]{1,32}$/;

export async function findRsvp(formData: FormData) {
  const token = formData.get("token");
  const trimmed = typeof token === "string" ? token.trim() : "";

  if (!trimmed || !TOKEN_PATTERN.test(trimmed)) {
    redirect("/?error=1");
  }

  const supabase = createSupabaseServerClient();
  const { data: party, error } = await supabase
    .from("parties")
    .select("token")
    .ilike("token", trimmed)
    .maybeSingle();

  if (error) {
    throw new Error(error.message);
  }

  if (!party) {
    redirect("/?error=1");
  }

  redirect(`/rsvp/${party.token}`);
}
