"use client";

import Button from "./Button";
import AllergyPicker from "./AllergyPicker";
import type { Guest } from "@/lib/types";
import { text } from "@/lib/wedding";

interface GuestRsvpFieldProps {
  guest: Guest;
  attending: boolean | null;
  onAttendingChange: (attending: boolean) => void;
  locked: boolean;
}

export default function GuestRsvpField({
  guest,
  attending,
  onAttendingChange,
  locked,
}: GuestRsvpFieldProps) {
  return (
    <div className="flex flex-col gap-3 rounded-xl border border-border p-4">
      <input
        type="hidden"
        name={`attending__${guest.id}`}
        value={attending === null ? "" : String(attending)}
      />

      <div className="font-medium text-foreground">{guest.name}</div>

      <div className="flex gap-3">
        <Button
          type="button"
          variant={attending === true ? "primary" : "secondary"}
          aria-pressed={attending === true}
          onClick={() => onAttendingChange(true)}
          disabled={locked}
          size="sm"
          className="flex-1"
        >
          {text.form.attendingYes}
        </Button>
        <Button
          type="button"
          variant={attending === false ? "primary" : "secondary"}
          aria-pressed={attending === false}
          onClick={() => onAttendingChange(false)}
          disabled={locked}
          size="sm"
          className="flex-1"
        >
          {text.form.attendingNo}
        </Button>
      </div>

      {/* Hidden rather than unmounted while "not attending" is picked, so
          toggling the answer back doesn't throw away allergy choices the
          guest just made. (The server ignores allergies for non-attendees.) */}
      <div hidden={attending !== true}>
        <AllergyPicker
          name={`allergyTags__${guest.id}`}
          otherFieldName={`allergyOther__${guest.id}`}
          defaultValue={guest.allergy_tags}
          defaultOtherValue={guest.allergy_note}
          disabled={locked}
        />
      </div>
    </div>
  );
}
