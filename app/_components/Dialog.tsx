"use client";

import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { FloralDivider } from "./FloralCorners";

interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  children: ReactNode;
  className?: string;
}

export default function Dialog({
  open,
  onOpenChange,
  title,
  children,
  className = "max-w-sm",
}: DialogProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open && !dialog.open) {
      dialog.showModal();
    } else if (!open && dialog.open) {
      dialog.close();
    }
  }, [open]);

  return (
    <dialog
      ref={dialogRef}
      onClose={() => onOpenChange(false)}
      onClick={(e) => {
        // A click on the backdrop *and* a click on the dialog's own padding
        // both report the <dialog> as their target, so check the position
        // too — otherwise clicking near an edge inside the box closes it.
        const dialog = dialogRef.current;
        if (!dialog || e.target !== dialog) return;
        const rect = dialog.getBoundingClientRect();
        const inside =
          e.clientX >= rect.left &&
          e.clientX <= rect.right &&
          e.clientY >= rect.top &&
          e.clientY <= rect.bottom;
        if (!inside) dialog.close();
      }}
      // Styled like a small printed invitation card: the same gold double
      // border as the page frame. Open/close animation lives in globals.css.
      className={`modal m-auto w-full border-[3px] border-gold bg-surface p-7 text-foreground shadow-2xl shadow-foreground/15 outline outline-offset-[-9px] outline-gold ${className}`}
    >
      <h2 className="text-center font-display text-2xl font-semibold">
        {title}
      </h2>
      <div className="mt-2">
        <FloralDivider />
      </div>
      {children}
    </dialog>
  );
}
