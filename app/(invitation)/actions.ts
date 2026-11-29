"use server";

import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isPlausibleToken } from "@/lib/guests/token";
import { canAttempt, recordFailure } from "@/lib/rateLimit";

export async function findRsvp(formData: FormData) {
  const token = formData.get("token");
  const trimmed = typeof token === "string" ? token.trim() : "";

  if (!(await canAttempt("invite"))) {
    redirect("/?error=2");
  }

  // Validated before `ilike`, which would otherwise treat `%`/`_`/`*` as
  // wildcards and match someone else's code.
  if (!trimmed || !isPlausibleToken(trimmed)) {
    await recordFailure("invite");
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
    await recordFailure("invite");
    redirect("/?error=1");
  }

  redirect(`/rsvp/${party.token}`);
}
