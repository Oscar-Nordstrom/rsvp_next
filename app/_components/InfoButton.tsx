"use client";

import { useState } from "react";
import type { ReactNode } from "react";
import Button from "./Button";
import Dialog from "./Dialog";
import { text } from "@/lib/wedding";

interface InfoButtonProps {
  label: ReactNode;
  /** Short line under the label saying what the popup contains. */
  description?: ReactNode;
  title: string;
  children: ReactNode;
  className?: string;
}

// A card-style trigger matching the page's other cards (same rounded border
// as the guest cards, display-font heading), with a gold arrow so it reads
// as "opens more details" rather than "performs an action".
export default function InfoButton({
  label,
  description,
  title,
  children,
  className,
}: InfoButtonProps) {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className={`group flex w-full items-center gap-4 rounded-xl border border-border p-4 text-left transition duration-200 hover:border-gold/60 hover:bg-surface-hover active:scale-[0.99] ${className ?? ""}`}
      >
        <span className="flex-1">
          <span className="block font-display text-lg font-semibold text-foreground">
            {label}
          </span>
          {description && (
            <span className="mt-0.5 block text-sm text-muted">
              {description}
            </span>
          )}
        </span>
        <span
          aria-hidden
          className="text-xl text-gold transition-transform duration-200 group-hover:translate-x-0.5"
        >
          →
        </span>
      </button>

      <Dialog open={open} onOpenChange={setOpen} title={title}>
        <div className="mt-4 flex flex-col gap-2 text-sm text-muted">
          {children}
        </div>
        <div className="mt-6 flex justify-center">
          <Button
            type="button"
            variant="secondary"
            size="sm"
            onClick={() => setOpen(false)}
          >
            {text.rsvp.close}
          </Button>
        </div>
      </Dialog>
    </>
  );
}
