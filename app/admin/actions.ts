"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { destroyAdminSession, isAdmin } from "@/lib/admin/auth";
import { generateGuestToken } from "@/lib/guests/token";
import { MAX_PARTY_SIZE } from "@/lib/guests/party";
import { MAX_PARTY_NAME_LENGTH } from "@/lib/types";

async function requireAdmin() {
  if (!(await isAdmin())) {
    redirect("/admin/login");
  }
}

// Party names are optional: blank means "no name" (stored as null).
function parsePartyName(value: FormDataEntryValue | null): string | null {
  const name = typeof value === "string" ? value.trim() : "";
  if (name.length > MAX_PARTY_NAME_LENGTH) {
    throw new Error(
      `A party name can be at most ${MAX_PARTY_NAME_LENGTH} characters`,
    );
  }
  return name || null;
}

export async function addParty(formData: FormData) {
  await requireAdmin();

  const names = formData
    .getAll("names")
    .filter((value): value is string => typeof value === "string")
    .map((name) => name.trim())
    .filter(Boolean);
  const partyName = parsePartyName(formData.get("partyName"));

  if (names.length === 0) {
    throw new Error("At least one guest name is required");
  }
  if (names.length > MAX_PARTY_SIZE) {
    throw new Error(`A party can have at most ${MAX_PARTY_SIZE} guests`);
  }

  const supabase = createSupabaseServerClient();

  // Token collisions are exceedingly unlikely at 32^5 combinations for a
  // guest list this size, but retry a few times rather than fail outright.
  for (let attempt = 0; attempt < 5; attempt++) {
    const { data: party, error } = await supabase
      .from("parties")
      .insert({ token: generateGuestToken(), name: partyName })
      .select("id")
      .single();

    if (!error && party) {
      // Rows inserted in one statement would all share the same `now()`, so
      // give each guest a distinct, increasing `created_at`. Guests are
      // listed in that order, keeping the first-entered name first (it's
      // the one the RSVP page greets).
      const base = Date.now();
      const { error: guestsError } = await supabase.from("guests").insert(
        names.map((name, index) => ({
          party_id: party.id,
          name,
          created_at: new Date(base + index).toISOString(),
        })),
      );

      if (guestsError) {
        // The two inserts aren't one transaction: roll back the party so a
        // failure doesn't leave an empty invite with a live code behind.
        await supabase.from("parties").delete().eq("id", party.id);
        throw new Error(guestsError.message);
      }

      revalidatePath("/admin");
      return;
    }

    if (error && error.code !== "23505") {
      throw new Error(error.message);
    }
  }

  throw new Error("Could not generate a unique invite code, please try again");
}

export async function updateGuestName(formData: FormData) {
  await requireAdmin();

  const id = formData.get("id");
  const name = formData.get("name");
  if (typeof id !== "string" || !id) {
    throw new Error("Missing guest id");
  }
  if (typeof name !== "string" || !name.trim()) {
    throw new Error("Name is required");
  }

  const supabase = createSupabaseServerClient();
  const { error } = await supabase
    .from("guests")
    .update({ name: name.trim() })
    .eq("id", id);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/admin");
}

export async function updatePartyName(formData: FormData) {
  await requireAdmin();

  const id = formData.get("id");
  if (typeof id !== "string" || !id) {
    throw new Error("Missing party id");
  }
  const name = parsePartyName(formData.get("name"));

  const supabase = createSupabaseServerClient();
  const { error } = await supabase
    .from("parties")
    .update({ name })
    .eq("id", id);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/admin");
}

export async function addGuestToParty(formData: FormData) {
  await requireAdmin();

  const partyId = formData.get("partyId");
  const name = formData.get("name");
  if (typeof partyId !== "string" || !partyId) {
    throw new Error("Missing party id");
  }
  if (typeof name !== "string" || !name.trim()) {
    throw new Error("Name is required");
  }

  const supabase = createSupabaseServerClient();
  const { error } = await supabase
    .from("guests")
    .insert({ party_id: partyId, name: name.trim() });

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/admin");
}

export async function deleteGuest(formData: FormData) {
  await requireAdmin();

  const id = formData.get("id");
  if (typeof id !== "string" || !id) {
    throw new Error("Missing guest id");
  }

  const supabase = createSupabaseServerClient();
  const { error } = await supabase.from("guests").delete().eq("id", id);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/admin");
}

export async function deleteParty(formData: FormData) {
  await requireAdmin();

  const id = formData.get("id");
  if (typeof id !== "string" || !id) {
    throw new Error("Missing party id");
  }

  const supabase = createSupabaseServerClient();
  const { error } = await supabase.from("parties").delete().eq("id", id);

  if (error) {
    throw new Error(error.message);
  }

  revalidatePath("/admin");
}

export async function logout() {
  await destroyAdminSession();
  redirect("/admin/login");
}
