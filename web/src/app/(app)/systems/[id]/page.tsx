"use client";

import { ArrowLeft, CheckCircle2, Pencil, PlusCircle } from "lucide-react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { ActionItem } from "@/components/action-item";
import { ConfirmButton } from "@/components/confirm-button";
import { CategoryTiles } from "@/components/coverage";
import { RiskCard } from "@/components/risk-card";
import { RiskForm } from "@/components/risk-form";
import { SystemForm } from "@/components/system-form";
import { Button, buttonClass, card, ErrorNote, formatDate, LevelBadge, Loading, Progress, STATUS_LABEL } from "@/components/ui";
import { api, ApiError, useApi } from "@/lib/api";
import { CATEGORIES, type Action, type ActionKind, type Catalogue, type Category, type SystemDetail } from "@/lib/types";

const TABS = [["risks", "Risks"], ["plan", "Action plan"], ["activity", "Activity"]] as const;

const PLAN: [ActionKind, string, string][] = [
  ["mitigation", "Mitigations", "Steps that reduce the chance or impact of harm."],
  ["oversight", "Human oversight", "Who can check, override or stop the system."],
  ["review", "Regular review", "When each risk is looked at again."],
];

// Defined once so it runs only when the form appears, not on every render.
const reveal = (form: HTMLDivElement | null) => form?.scrollIntoView({ block: "start" });

export default function SystemPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { data: system, error, setData, retry } = useApi<SystemDetail>(`/systems/${encodeURIComponent(id)}`);
  const catalogue = useApi<Catalogue>("/catalogue").data;
  const [tab, setTab] = useState<(typeof TABS)[number][0]>("risks");
  const [adding, setAdding] = useState<Category | null>(null);
  const [editing, setEditing] = useState(false);
  const [problem, setProblem] = useState("");

  if (error) {
    return error.status === 404 || error.status === 422 ? (
      <div className="space-y-3">
        <h1 className="text-2xl font-bold">AI system not found</h1>
        <Link href="/" className={buttonClass("secondary")}>Back to dashboard</Link>
      </div>
    ) : (
      <ErrorNote message={error.message} onRetry={retry} />
    );
  }
  if (!system) return <Loading />;

  async function change(path: string, method: string, body?: unknown) {
    setProblem("");
    try {
      setData(await api<SystemDetail>(path, method, body));
      return true;
    } catch (reason) {
      setProblem((reason as ApiError).message);
      return false;
    }
  }

  async function remove() {
    try {
      await api(`/systems/${system!.id}`, "DELETE");
      router.push("/");
    } catch (reason) {
      setProblem((reason as ApiError).message);
    }
  }

  const toggle = (action: Action) => change(`/actions/${action.id}`, "PATCH", { done: !action.done });
  const missing = (Object.keys(CATEGORIES) as Category[]).filter((c) => system.coverage[c] === "not_assessed");
  const completed = system.assessment_status === "completed";

  return (
    <div className="space-y-6">
      <Link href="/" className="-mb-3 inline-flex min-h-11 items-center gap-1.5 text-sm font-semibold text-muted hover:text-primary">
        <ArrowLeft aria-hidden className="size-4" /> Dashboard
      </Link>
      <section className={`${card} p-5 sm:p-6`}>
        {editing ? (
          <SystemForm system={system} onSaved={(s) => { setData(s); setEditing(false); }} onCancel={() => setEditing(false)} />
        ) : (
          <>
            <div className="flex flex-wrap items-start justify-between gap-3">
              <h1 className="min-w-0 text-2xl font-bold break-words">{system.name}</h1>
              <LevelBadge level={system.overall_level} />
            </div>
            <p className="mt-2 max-w-3xl break-words whitespace-pre-line text-muted">{system.purpose}</p>
            <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-3">
              <div><dt className="text-muted">Industry</dt><dd className="font-semibold break-words">{system.industry}</dd></div>
              <div><dt className="text-muted">Intended users</dt><dd className="font-semibold break-words">{system.intended_users}</dd></div>
              <div><dt className="mb-1 text-muted">Action progress</dt><dd><Progress done={system.actions_done} total={system.actions_total} /></dd></div>
            </dl>
            <div className="mt-4 flex flex-wrap justify-end gap-1">
              <Button variant="quiet" onClick={() => setEditing(true)}><Pencil aria-hidden className="size-4" /> Edit details</Button>
              <ConfirmButton label="Delete system" confirmLabel="Delete system and its risks" onConfirm={remove} />
            </div>
          </>
        )}
      </section>

      <CategoryTiles
        coverage={system.coverage}
        risks={system.risks}
        onAdd={(category) => { setTab("risks"); setAdding(category); }}
      />

      <section className={`${card} flex flex-wrap items-center gap-4 p-5`}>
        <div className="min-w-0 flex-1 basis-64">
          <h2 className="flex items-center gap-2 font-bold">
            {completed && <CheckCircle2 aria-hidden className="size-5 text-low" />}
            Assessment: {STATUS_LABEL[system.assessment_status]}
          </h2>
          <p className="text-sm text-muted">
            {completed && system.next_review_date
              ? `${system.review_overdue ? "Review was due" : "Next review due"} ${formatDate(system.next_review_date)}.`
              : missing.length
                ? `Still to assess: ${missing.map((c) => CATEGORIES[c].toLowerCase()).join(", ")}.`
                : "All four categories are covered. Confirm to sign off and set the review date."}
          </p>
        </div>
        {(!completed || system.review_overdue) && (
          <Button disabled={missing.length > 0} onClick={() => change(`/systems/${system.id}/complete`, "POST")}>
            {completed ? "Confirm review" : "Complete assessment"}
          </Button>
        )}
      </section>

      <ErrorNote message={problem} />

      <div role="group" aria-label="Sections" className="flex gap-1 border-b border-line">
        {TABS.map(([key, label]) => (
          <button
            key={key}
            type="button"
            aria-pressed={tab === key}
            onClick={() => setTab(key)}
            className="-mb-px min-h-11 border-b-2 border-transparent px-4 text-sm font-semibold text-muted aria-pressed:border-primary aria-pressed:text-primary"
          >
            {label}
          </button>
        ))}
      </div>

      {tab === "risks" && (
        <div className="space-y-4">
          {adding ? (
            <div key={adding} ref={reveal} className={`${card} scroll-mt-4 p-5`}>
              <RiskForm
                systemId={system.id}
                catalogue={catalogue}
                initialCategory={adding}
                onSaved={(s) => { setData(s); setAdding(null); }}
                onCancel={() => setAdding(null)}
              />
            </div>
          ) : (
            <Button onClick={() => setAdding(missing[0] ?? "bias")}>
              <PlusCircle aria-hidden className="size-5" /> Record a risk
            </Button>
          )}
          {system.risks.length === 0 ? (
            <p className={`${card} p-8 text-center text-muted`}>
              No risks recorded yet. Work through bias, data privacy, transparency and security.
            </p>
          ) : (
            <ul className="space-y-4">
              {system.risks.map((risk) => (
                <RiskCard key={risk.id} systemId={system.id} risk={risk} catalogue={catalogue} change={change} onSaved={setData} onToggle={toggle} />
              ))}
            </ul>
          )}
        </div>
      )}

      {tab === "plan" && (
        <div className="space-y-4">
          <p className="text-muted">
            {system.actions_done} of {system.actions_total} recommended actions done.
          </p>
          {PLAN.map(([kind, title, about]) => {
            const items = system.risks.flatMap((risk) =>
              risk.actions.filter((a) => a.kind === kind).map((action) => ({ action, risk })),
            );
            return (
              <section key={kind} className={`${card} p-5`}>
                <h2 className="font-bold">{title}</h2>
                <p className="text-sm text-muted">{about}</p>
                {items.length === 0 ? (
                  <p className="mt-3 text-sm text-muted">Record a risk to get recommendations.</p>
                ) : (
                  <ul className="mt-2">
                    {items.map(({ action, risk }) => (
                      <ActionItem key={action.id} action={action} context={`${CATEGORIES[risk.category]}: ${risk.title}`} onToggle={toggle} />
                    ))}
                  </ul>
                )}
              </section>
            );
          })}
          <p className="text-sm text-muted">
            These recommendations support an initial assessment. They are not a legal compliance determination.
          </p>
        </div>
      )}

      {tab === "activity" && (
        <ol className={`${card} divide-y divide-line`}>
          {system.activity.map((entry) => (
            <li key={entry.id} className="px-5 py-3 text-sm">
              <span className="block break-words">{entry.event}</span>
              <span className="text-muted">{entry.user_email} · {formatDate(entry.created_at)}</span>
            </li>
          ))}
        </ol>
      )}
    </div>
  );
}
