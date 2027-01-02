"use client";

import { ShieldCheck } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { api, ApiError, useApi } from "@/lib/api";
import { AuthShowcase } from "./auth-showcase";
import { Button, card, ErrorNote, Field } from "./ui";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const [error, setError] = useState<ApiError>();
  const [busy, setBusy] = useState(false);
  const creating = mode === "register";
  const { data: demo } = useApi<{ enabled: boolean }>("/auth/demo");

  async function openDemo() {
    setBusy(true);
    setError(undefined);
    try {
      await api("/auth/demo", "POST");
      window.location.assign("/");
    } catch (reason) {
      setError(reason as ApiError);
      setBusy(false);
    }
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(undefined);
    try {
      await api(`/auth/${mode}`, "POST", Object.fromEntries(new FormData(event.currentTarget)));
      // A full navigation so no data from an earlier account stays in memory.
      window.location.assign("/");
    } catch (reason) {
      setError(reason as ApiError);
      setBusy(false);
    }
  }

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)]">
    <AuthShowcase />
    <main className="mx-auto flex min-h-screen w-full max-w-md flex-col justify-center px-4 py-10">
      <p className="mb-6 flex items-center gap-2 text-lg font-bold">
        <ShieldCheck aria-hidden className="size-6 text-primary" /> GovernLens
      </p>
      <div className={`${card} p-6 sm:p-8`}>
        <h1 className="text-2xl font-bold">{creating ? "Create your account" : "Sign in"}</h1>
        <p className="mt-1 mb-6 text-muted">
          {creating ? "Start assessing the AI systems you are responsible for." : "Continue your AI risk assessments."}
        </p>
        <ErrorNote message={error?.message} />
        {demo?.enabled && !creating && (
          <div className="mt-4 mb-6 rounded-lg border border-line bg-tint p-4">
            <p className="text-sm font-semibold">Reviewing for Palnova AI?</p>
            <p className="mt-1 mb-3 text-sm text-muted">
              Open a shared account with example data. No sign-up or password needed.
            </p>
            <Button onClick={openDemo} disabled={busy} className="w-full">
              Log in with demo account
            </Button>
          </div>
        )}
        <form onSubmit={submit} className="mt-4 space-y-4">
          <Field label="Email" name="email" type="email" autoComplete="email" required maxLength={254} error={error?.fields.email} />
          <Field
            label="Password"
            name="password"
            type="password"
            autoComplete={creating ? "new-password" : "current-password"}
            required
            minLength={creating ? 10 : 1}
            maxLength={128}
            hint={creating ? "At least 10 characters." : undefined}
            error={error?.fields.password}
          />
          <Button type="submit" variant={demo?.enabled && !creating ? "secondary" : "primary"} disabled={busy} className="w-full">
            {busy ? "Please wait…" : creating ? "Create account" : "Sign in"}
          </Button>
        </form>
      </div>
      <p className="mt-4 text-center text-sm text-muted">
        {creating ? "Already have an account?" : "New here?"}{" "}
        <Link href={creating ? "/login" : "/register"} className="font-semibold text-primary underline">
          {creating ? "Sign in" : "Create an account"}
        </Link>
      </p>
      <p className="mt-2 text-center text-sm">
        <Link href="/flowchart" className="inline-flex min-h-11 items-center font-semibold text-primary underline">
          See how GovernLens works
        </Link>
      </p>
    </main>
    </div>
  );
}
