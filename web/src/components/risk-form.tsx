"use client";

import { useState } from "react";
import { api, ApiError } from "@/lib/api";
import { CATEGORIES, type Catalogue, type Category, type Risk, type SystemDetail } from "@/lib/types";
import { Button, ErrorNote, Field, LEVELS } from "./ui";

export function RiskForm({
  systemId,
  risk,
  catalogue,
  initialCategory = "bias",
  onSaved,
  onCancel,
}: {
  systemId: number;
  risk?: Risk;
  catalogue?: Catalogue;
  initialCategory?: Category;
  onSaved: (system: SystemDetail) => void;
  onCancel: () => void;
}) {
  const [category, setCategory] = useState<Category>(risk?.category ?? initialCategory);
  const [title, setTitle] = useState(risk?.title ?? "");
  const [description, setDescription] = useState(risk?.description ?? "");
  const [error, setError] = useState<ApiError>();
  const [busy, setBusy] = useState(false);
  const guide = catalogue?.categories.find((c) => c.id === category);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(undefined);
    const level = new FormData(event.currentTarget).get("level");
    try {
      onSaved(
        risk
          ? await api<SystemDetail>(`/risks/${risk.id}`, "PATCH", { title, description, level })
          : await api<SystemDetail>(`/systems/${systemId}/risks`, "POST", { category, title, description, level }),
      );
    } catch (reason) {
      setError(reason as ApiError);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <h3 className="text-lg font-bold">{risk ? "Edit risk" : "Record a risk"}</h3>
      <ErrorNote message={error?.message} />
      {!risk && (
        <Field
          label="Category"
          name="category"
          options={Object.entries(CATEGORIES)}
          value={category}
          onChange={(e) => setCategory(e.target.value as Category)}
        />
      )}
      {guide && (
        <div className="rounded-lg bg-tint p-3 text-sm">
          <p><strong>Ask yourself:</strong> {guide.question}</p>
          {!risk && (
            <button
              type="button"
              className="mt-1 min-h-11 font-semibold text-primary underline"
              onClick={() => { setTitle(guide.example.title); setDescription(guide.example.description); }}
            >
              Start from a recruitment example
            </button>
          )}
        </div>
      )}
      <Field label="Risk title" name="title" required minLength={3} maxLength={160} value={title} onChange={(e) => setTitle(e.target.value)} error={error?.fields.title} />
      <Field label="Description" name="description" multiline required minLength={10} maxLength={2000} value={description} onChange={(e) => setDescription(e.target.value)} error={error?.fields.description} hint="What could go wrong, and who would be affected." />
      <Field
        label="Risk level"
        name="level"
        options={(["low", "medium", "high"] as const).map((l) => [l, LEVELS[l].short])}
        defaultValue={risk?.level ?? "medium"}
        error={error?.fields.level}
        hint="Consider how likely the harm is and how badly it would affect a person."
      />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={busy}>{busy ? "Saving…" : risk ? "Save risk" : "Add risk"}</Button>
        <Button variant="secondary" onClick={onCancel}>Cancel</Button>
      </div>
    </form>
  );
}
