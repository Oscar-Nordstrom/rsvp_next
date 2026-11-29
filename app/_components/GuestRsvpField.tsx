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

      {/* Collapsed rather than unmounted while "not attending" is picked, so
          toggling the answer back doesn't throw away allergy choices the
          guest just made (the server ignores allergies for non-attendees).
          The 0fr→1fr grid row animates the height; `inert` keeps the
          collapsed fields out of the tab order and screen readers.
          Margins: when collapsed, -mt-3 cancels the parent's gap so no
          empty space is left; when open, the -1 margins offset the inner
          p-1, which only exists so focus rings aren't clipped. */}
      <div
        inert={attending !== true}
        className={`-mx-1 grid transition-[grid-template-rows,opacity,margin] duration-300 ease-out ${
          attending === true
            ? "-my-1 grid-rows-[1fr] opacity-100"
            : "-mt-3 mb-0 grid-rows-[0fr] opacity-0"
        }`}
      >
        <div className="overflow-hidden">
          <div className="p-1">
            <AllergyPicker
              name={`allergyTags__${guest.id}`}
              otherFieldName={`allergyOther__${guest.id}`}
              defaultValue={guest.allergy_tags}
              defaultOtherValue={guest.allergy_note}
              disabled={locked}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
