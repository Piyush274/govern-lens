"use client";

import { Pencil } from "lucide-react";
import { useState } from "react";
import { CATEGORIES, type Action, type Catalogue, type Risk, type RiskStatus, type SystemDetail } from "@/lib/types";
import { ActionItem } from "./action-item";
import { ConfirmButton } from "./confirm-button";
import { RiskForm } from "./risk-form";
import { Button, card, Field, LevelBadge } from "./ui";

const STATUS: [RiskStatus, string][] = [
  ["open", "Open"],
  ["mitigating", "Being mitigated"],
  ["addressed", "Addressed"],
];

export function RiskCard({
  systemId,
  risk,
  catalogue,
  change,
  onSaved,
  onToggle,
}: {
  systemId: number;
  risk: Risk;
  catalogue?: Catalogue;
  change: (path: string, method: string, body?: unknown) => Promise<boolean>;
  onSaved: (system: SystemDetail) => void;
  onToggle: (action: Action) => void;
}) {
  const [editing, setEditing] = useState(false);
  const [note, setNote] = useState(risk.mitigation_note);
  const done = risk.actions.filter((a) => a.done).length;
  const remaining = risk.actions.length - done;

  if (editing) {
    return (
      <li className={`${card} p-5`}>
        <RiskForm
          systemId={systemId}
          risk={risk}
          catalogue={catalogue}
          onSaved={(system) => { onSaved(system); setEditing(false); }}
          onCancel={() => setEditing(false)}
        />
      </li>
    );
  }

  return (
    <li className={`${card} p-5`}>
      <div className="flex flex-wrap items-center gap-2">
        <LevelBadge level={risk.status === "addressed" ? "addressed" : risk.level} />
        <span className="text-sm font-semibold text-muted">{CATEGORIES[risk.category]}</span>
      </div>
      <h3 className="mt-2 text-lg font-bold break-words">{risk.title}</h3>
      <p className="mt-1 break-words whitespace-pre-line text-muted">{risk.description}</p>

      <details open={risk.status !== "addressed"} className="mt-4 border-t border-line pt-2">
        <summary className="flex min-h-11 items-center text-sm font-semibold text-primary">
          Recommendations: {done} of {risk.actions.length} done
        </summary>
        <ul>
          {risk.actions.map((action) => (
            <ActionItem key={action.id} action={action} onToggle={onToggle} />
          ))}
        </ul>
      </details>

      <div className="mt-3 grid gap-3 border-t border-line pt-4 sm:grid-cols-[12rem_1fr]">
        <div>
          <Field
            label="Status"
            name="status"
            options={STATUS}
            value={risk.status}
            onChange={(e) => change(`/risks/${risk.id}`, "PATCH", { status: e.target.value })}
            hint={remaining ? `${remaining} actions left before this can be addressed.` : undefined}
          />
        </div>
        <form
          onSubmit={(e) => { e.preventDefault(); change(`/risks/${risk.id}`, "PATCH", { mitigation_note: note }); }}
        >
          <Field label="How it is being addressed" name="mitigation_note" multiline maxLength={2000} value={note} onChange={(e) => setNote(e.target.value)} />
          {note.trim() !== risk.mitigation_note && <Button type="submit" variant="secondary" className="mt-2">Save note</Button>}
        </form>
      </div>

      <div className="mt-3 flex flex-wrap justify-end gap-1">
        <Button variant="quiet" onClick={() => setEditing(true)}>
          <Pencil aria-hidden className="size-4" /> Edit
        </Button>
        <ConfirmButton label="Remove" confirmLabel="Remove this risk" onConfirm={() => change(`/risks/${risk.id}`, "DELETE")} />
      </div>
    </li>
  );
}
