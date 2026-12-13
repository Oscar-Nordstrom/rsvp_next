"use client";

import { useId, useState } from "react";
import SubmitButton from "@/app/_components/SubmitButton";
import ConfirmButton from "@/app/_components/ConfirmButton";
import CopyButton from "@/app/_components/CopyButton";
import { MAX_PARTY_NAME_LENGTH, type AdminParty } from "@/lib/types";

interface PartyCardProps {
  party: AdminParty;
  updatePartyName: (formData: FormData) => void;
  updateGuestName: (formData: FormData) => void;
  addGuestToParty: (formData: FormData) => void;
  deleteGuest: (formData: FormData) => void;
  deleteParty: (formData: FormData) => void;
}

function attendanceBadge(attending: boolean | null) {
  if (attending === null) return "No response yet";
  return attending ? "Attending ✅" : "Not attending ❌";
}

// Shown when a party has no name yet, so collapsed parties stay recognizable.
function fallbackName(party: AdminParty) {
  const names = party.guests.map((guest) => guest.name).join(", ");
  return names || "Unnamed party";
}

export default function PartyCard({
  party,
  updatePartyName,
  updateGuestName,
  addGuestToParty,
  deleteGuest,
  deleteParty,
}: PartyCardProps) {
  const [addingGuest, setAddingGuest] = useState(false);
  const [collapsed, setCollapsed] = useState(false);
  const detailsId = useId();

  const toggle = (
    <button
      type="button"
      onClick={() => setCollapsed((c) => !c)}
      aria-expanded={!collapsed}
      aria-controls={detailsId}
      aria-label={collapsed ? "Expand party" : "Collapse party"}
      className="shrink-0 rounded-full border border-border px-2.5 py-1 text-xs text-subtle transition hover:bg-surface-hover"
    >
      <span
        aria-hidden
        className={`inline-block transition-transform duration-200 ${collapsed ? "" : "rotate-180"}`}
      >
        ▾
      </span>
    </button>
  );

  // One layout for both states: the header row keeps the same height (the
  // name field just turns read-only and the Save button fades out), so it
  // never jumps. The details below animate their height via the grid-rows
  // 0fr <-> 1fr trick, which can animate to the content's natural height.
  return (
    <li className="flex flex-col py-4">
      <div className="flex items-center gap-2">
        <form action={updatePartyName} className="flex min-w-0 flex-1 gap-2">
          <input type="hidden" name="id" value={party.id} />
          <input
            type="text"
            name="name"
            defaultValue={party.name ?? ""}
            placeholder={fallbackName(party)}
            maxLength={MAX_PARTY_NAME_LENGTH}
            aria-label="Party name (only visible to admins)"
            readOnly={collapsed}
            tabIndex={collapsed ? -1 : undefined}
            onClick={collapsed ? () => setCollapsed(false) : undefined}
            className={`min-w-0 flex-1 truncate rounded-md border bg-transparent px-3 py-1.5 font-display text-lg font-semibold text-foreground transition-colors duration-300 placeholder:italic ${
              collapsed ? "cursor-pointer border-transparent" : "border-border"
            }`}
          />
          <SubmitButton
            variant="secondary"
            size="sm"
            disabled={collapsed}
            aria-hidden={collapsed}
            tabIndex={collapsed ? -1 : undefined}
            className={`transition-opacity duration-300 ${collapsed ? "opacity-0" : ""}`}
          >
            Save
          </SubmitButton>
        </form>
        {toggle}
      </div>

      <div
        id={detailsId}
        inert={collapsed}
        className={`grid transition-[grid-template-rows,opacity] duration-300 ease-in-out ${
          collapsed
            ? "grid-rows-[0fr] opacity-0"
            : "grid-rows-[1fr] opacity-100"
        }`}
      >
        <div className="flex min-h-0 flex-col gap-3 overflow-hidden">
          <div className="flex items-center gap-2 pt-3">
            <span className="rounded-md border border-border bg-surface-hover px-2.5 py-1 font-mono text-base font-semibold tracking-widest text-foreground">
              {party.token}
            </span>
            <CopyButton value={party.token} />
            <form action={deleteParty} className="ml-auto">
              <input type="hidden" name="id" value={party.id} />
              <ConfirmButton
                variant="danger"
                size="sm"
                confirmTitle="Remove party?"
                confirmMessage="This will remove every guest in this party and their RSVP link. This can't be undone."
                confirmLabel="Remove"
              >
                Remove party
              </ConfirmButton>
            </form>
          </div>

          {party.note && (
            <p className="text-xs text-subtle">
              Message: &quot;{party.note}&quot;
            </p>
          )}

          {party.transport !== null && (
            <p className="text-xs text-subtle">
              Transport: {party.transport ? "Yes ✅" : "No ❌"}
            </p>
          )}

          <ul className="flex flex-col gap-2">
            {party.guests.map((guest) => (
              <li
                key={guest.id}
                className="flex flex-col gap-1 rounded-xl border border-border p-3 transition-colors hover:bg-surface-hover"
              >
                <div className="flex items-center gap-2">
                  <form action={updateGuestName} className="flex flex-1 gap-2">
                    <input type="hidden" name="id" value={guest.id} />
                    <input
                      type="text"
                      name="name"
                      defaultValue={guest.name}
                      required
                      className="flex-1 rounded-md border border-border bg-transparent px-3 py-1.5 text-sm"
                    />
                    <SubmitButton variant="secondary" size="sm">
                      Save
                    </SubmitButton>
                  </form>
                  <form action={deleteGuest}>
                    <input type="hidden" name="id" value={guest.id} />
                    <ConfirmButton
                      variant="danger"
                      size="sm"
                      confirmTitle="Remove guest?"
                      confirmMessage={`This will remove ${guest.name} from this party.`}
                      confirmLabel="Remove"
                    >
                      Remove
                    </ConfirmButton>
                  </form>
                </div>
                <div className="text-xs text-subtle">
                  {attendanceBadge(guest.attending)}
                  {guest.allergy_tags.length > 0 &&
                    ` · ${guest.allergy_tags.join(", ")}`}
                  {guest.allergy_note ? ` ("${guest.allergy_note}")` : ""}
                </div>
              </li>
            ))}
          </ul>

          {addingGuest ? (
            <form
              action={async (formData) => {
                await addGuestToParty(formData);
                setAddingGuest(false);
              }}
              className="flex animate-fade-up gap-2"
            >
              <input type="hidden" name="partyId" value={party.id} />
              <input
                type="text"
                name="name"
                placeholder="Guest name"
                required
                autoFocus
                className="flex-1 rounded-md border border-border bg-transparent px-3 py-1.5 text-sm"
              />
              <SubmitButton variant="secondary" size="sm">
                Add
              </SubmitButton>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setAddingGuest(true)}
              className="self-start text-xs text-subtle underline underline-offset-2"
            >
              + Add guest to this party
            </button>
          )}
        </div>
      </div>
    </li>
  );
}
