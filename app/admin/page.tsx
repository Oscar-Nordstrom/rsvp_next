import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { isAdmin } from "@/lib/admin/auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import SubmitButton from "@/app/_components/SubmitButton";
import AddPartyForm from "./AddPartyForm";
import FloralFrame from "@/app/_components/FloralCorners";
import PartyCard from "./PartyCard";
import {
  addParty,
  addGuestToParty,
  deleteGuest,
  deleteParty,
  logout,
  updateGuestName,
  updatePartyName,
} from "./actions";
import type { AdminParty } from "@/lib/types";

export const metadata: Metadata = {
  robots: { index: false, follow: false },
};

export default async function AdminPage() {
  if (!(await isAdmin())) {
    redirect("/admin/login");
  }

  const supabase = createSupabaseServerClient();
  const { data, error } = await supabase
    .from("parties")
    .select(
      "id, name, token, note, transport, responded_at, guests(id, name, attending, allergy_tags, allergy_note)",
    )
    .order("created_at", { ascending: true })
    .order("id", { ascending: true })
    // Same stable guest order as the RSVP page (see getPartyByToken).
    .order("created_at", { referencedTable: "guests", ascending: true })
    .order("id", { referencedTable: "guests", ascending: true });

  // Don't render a failed load as an empty guest list — that would look
  // like every party had been deleted.
  if (error) {
    throw new Error(error.message);
  }

  const parties = (data ?? []) as AdminParty[];
  const allGuests = parties.flatMap((party) => party.guests);

  const totalGuests = allGuests.length;
  const respondedCount = parties.filter((p) => p.responded_at !== null).length;
  const attendingCount = allGuests.filter((g) => g.attending === true).length;
  const notAttendingCount = allGuests.filter(
    (g) => g.attending === false,
  ).length;

  return (
    <FloralFrame wide>
      <main className="stagger flex flex-1 flex-col gap-8">
        <div className="flex items-center justify-between">
          <h1 className="font-display text-3xl font-semibold text-foreground">
            Guests
          </h1>
          <form action={logout}>
            <SubmitButton variant="ghost">Log out</SubmitButton>
          </form>
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
          <div className="rounded-xl border border-border p-4">
            <div className="font-display text-3xl font-semibold text-foreground">
              {parties.length}
            </div>
            <div className="text-xs text-subtle">Invites</div>
          </div>
          <div className="rounded-xl border border-border p-4">
            <div className="font-display text-3xl font-semibold text-foreground">
              {totalGuests}
            </div>
            <div className="text-xs text-subtle">Total guests</div>
          </div>
          <div className="rounded-xl border border-border p-4">
            <div className="font-display text-3xl font-semibold text-foreground">
              {respondedCount}/{parties.length}
            </div>
            <div className="text-xs text-subtle">Responded</div>
          </div>
          <div className="rounded-xl border border-border p-4">
            <div className="font-display text-3xl font-semibold text-foreground">
              {attendingCount}
            </div>
            <div className="text-xs text-subtle">Attending</div>
          </div>
          <div className="rounded-xl border border-border p-4">
            <div className="font-display text-3xl font-semibold text-foreground">
              {notAttendingCount}
            </div>
            <div className="text-xs text-subtle">Not attending</div>
          </div>
        </div>

        <AddPartyForm
          action={addParty}
          existingNames={allGuests.map((guest) => guest.name)}
        />

        <ul className="flex flex-col divide-y divide-border">
          {parties.map((party) => (
            <PartyCard
              key={party.id}
              party={party}
              updatePartyName={updatePartyName}
              updateGuestName={updateGuestName}
              addGuestToParty={addGuestToParty}
              deleteGuest={deleteGuest}
              deleteParty={deleteParty}
            />
          ))}
        </ul>
      </main>
    </FloralFrame>
  );
}
