"use client";

import { useEffect, useRef, useState } from "react";
import Button from "./Button";

interface CopyButtonProps {
  value: string;
  label?: string;
  copiedLabel?: string;
}

export default function CopyButton({
  value,
  label = "Copy",
  copiedLabel = "Copied!",
}: CopyButtonProps) {
  const [copied, setCopied] = useState(false);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, []);

  return (
    <Button
      type="button"
      variant="secondary"
      size="sm"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value);
        } catch {
          // Clipboard API is unavailable on insecure origins or when the
          // browser denies permission — fail quietly instead of throwing.
          return;
        }
        setCopied(true);
        if (timeoutRef.current) clearTimeout(timeoutRef.current);
        timeoutRef.current = setTimeout(() => setCopied(false), 1500);
      }}
    >
      {copied ? copiedLabel : label}
    </Button>
  );
}
