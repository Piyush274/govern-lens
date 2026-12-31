"use client";

import { Trash2 } from "lucide-react";
import { useState } from "react";
import { Button } from "./ui";

/** Destructive actions take a second, explicit click. */
export function ConfirmButton({ label, confirmLabel, onConfirm }: { label: string; confirmLabel: string; onConfirm: () => void }) {
  const [asking, setAsking] = useState(false);
  if (!asking) {
    return (
      <Button variant="quiet" onClick={() => setAsking(true)}>
        <Trash2 aria-hidden className="size-4" /> {label}
      </Button>
    );
  }
  return (
    <span className="inline-flex flex-wrap gap-2">
      <Button variant="danger" autoFocus onClick={() => { setAsking(false); onConfirm(); }}>{confirmLabel}</Button>
      <Button variant="secondary" onClick={() => setAsking(false)}>Keep</Button>
    </span>
  );
}
