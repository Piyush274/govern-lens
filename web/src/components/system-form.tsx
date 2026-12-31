"use client";

import { useState } from "react";
import { api, ApiError } from "@/lib/api";
import type { SystemDetail } from "@/lib/types";
import { Button, ErrorNote, Field } from "./ui";

export function SystemForm({
  system,
  onSaved,
  onCancel,
}: {
  system?: SystemDetail;
  onSaved: (system: SystemDetail) => void;
  onCancel?: () => void;
}) {
  const [error, setError] = useState<ApiError>();
  const [busy, setBusy] = useState(false);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(undefined);
    const body = Object.fromEntries(new FormData(event.currentTarget));
    try {
      onSaved(await api<SystemDetail>(system ? `/systems/${system.id}` : "/systems", system ? "PATCH" : "POST", body));
    } catch (reason) {
      setError(reason as ApiError);
      setBusy(false);
    }
  }

  return (
    <form onSubmit={submit} className="space-y-4">
      <ErrorNote message={error?.message} />
      <Field label="System name" name="name" required minLength={2} maxLength={120} defaultValue={system?.name} error={error?.fields.name} />
      <Field label="Purpose" name="purpose" multiline required minLength={10} maxLength={2000} defaultValue={system?.purpose} error={error?.fields.purpose} hint="What it decides or produces, and what happens with the result." />
      <Field label="Industry" name="industry" required minLength={2} maxLength={80} defaultValue={system?.industry} error={error?.fields.industry} />
      <Field label="Intended users" name="intended_users" required minLength={2} maxLength={300} defaultValue={system?.intended_users} error={error?.fields.intended_users} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={busy}>{busy ? "Saving…" : system ? "Save changes" : "Register system"}</Button>
        {onCancel && <Button variant="secondary" onClick={onCancel}>Cancel</Button>}
      </div>
    </form>
  );
}
