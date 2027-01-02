"use client";

import { ArrowRight, ChevronRight, PlusCircle } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Coverage } from "@/components/coverage";
import { buttonClass, card, ErrorNote, formatDate, LevelBadge, LEVELS, Loading, Progress, STATUS_LABEL } from "@/components/ui";
import { useApi } from "@/lib/api";
import { CATEGORIES, type Category, type DashboardSummary, type Level, type SystemSummary } from "@/lib/types";

const LEVEL_ORDER: Level[] = ["high", "medium", "low"];
const BAR: Record<Level, string> = { high: "bg-high", medium: "bg-medium", low: "bg-low" };
const COLUMNS = "md:grid-cols-[minmax(0,1fr)_11rem_8.5rem_8rem_8rem] md:items-center";

export default function DashboardPage() {
  const summary = useApi<DashboardSummary>("/dashboard/summary");
  const systems = useApi<SystemSummary[]>("/systems");
  const [filter, setFilter] = useState("all");

  const error = summary.error ?? systems.error;
  if (error) return <ErrorNote message={error.message} onRetry={() => { summary.retry(); systems.retry(); }} />;
  if (!summary.data || !systems.data) return <Loading />;

  const data = summary.data;
  const shown = systems.data.filter((s) => filter === "all" || s.assessment_status === filter);
  const mostRisks = Math.max(1, ...Object.values(data.risks_by_category).map((c) => c.low + c.medium + c.high));
  const sum = (pick: (s: SystemSummary) => number) => systems.data!.reduce((total, s) => total + pick(s), 0);
  const totalRisks = sum((s) => s.risk_count);
  const notStarted = data.by_status.not_started;
  const openRisks = sum((s) => s.open_risk_count);
  const stats: [string, number, string][] = [
    ["AI systems", data.total_systems, notStarted ? `${notStarted} not assessed yet` : "All under assessment"],
    ["Assessments completed", data.by_status.completed, `of ${data.total_systems} registered`],
    ["Open high risks", data.open_risks_by_level.high, `${openRisks} open at any level`],
    ["Risks addressed", data.addressed_risks, `of ${totalRisks} recorded`],
  ];

  // Most urgent first: open high risks, then overdue reviews, then everything else.
  const byId = new Map(systems.data.map((s) => [s.id, s]));
  const urgency = (id: number) => {
    const system = byId.get(id);
    return system?.overall_level === "high" ? 2 : system?.review_overdue ? 1 : 0;
  };
  const [first, ...rest] = [...data.attention].sort((a, b) => urgency(b.system_id) - urgency(a.system_id));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold">Dashboard</h1>
          <p className="text-muted">Where your AI systems stand today.</p>
        </div>
        <Link href="/systems/new" className={buttonClass()}>
          <PlusCircle aria-hidden className="size-5" /> Register system
        </Link>
      </div>

      <dl className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {stats.map(([label, value, note]) => (
          <div key={label} className={`${card} p-4`}>
            <dt className="text-sm font-semibold text-muted">{label}</dt>
            <dd className={`mt-1 text-3xl font-bold tabular-nums ${label === "Open high risks" && value ? "text-high" : ""}`}>{value}</dd>
            <dd className="text-xs text-muted">{note}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className={`${card} p-5`}>
          <h2 className="font-bold">Needs attention</h2>
          {!first ? (
            <p className="mt-3 text-muted">Nothing needs attention right now.</p>
          ) : (
            <>
              <Link
                href={`/systems/${first.system_id}`}
                className="group mt-3 block rounded-lg border border-line bg-canvas p-4 transition-colors hover:border-primary"
              >
                <span className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-semibold text-muted">Start here</span>
                  <LevelBadge level={byId.get(first.system_id)?.overall_level ?? "not_assessed"} />
                </span>
                <span className="mt-2 block text-lg font-bold break-words">{first.system_name}</span>
                <span className="block text-sm text-muted">{first.reason}</span>
                <span className="mt-3 flex items-center gap-1.5 text-sm font-semibold text-primary">
                  Review system <ArrowRight aria-hidden className="size-4 transition-transform group-hover:translate-x-1" />
                </span>
              </Link>
              <ul className="mt-2 divide-y divide-line">
                {rest.map((item) => (
                  <li key={item.system_id}>
                    <Link href={`/systems/${item.system_id}`} className="flex min-h-11 items-center gap-3 py-2 hover:text-primary">
                      <span className="min-w-0 flex-1">
                        <span className="block font-semibold break-words">{item.system_name}</span>
                        <span className="block text-sm text-muted">{item.reason}</span>
                      </span>
                      <ChevronRight aria-hidden className="size-5 shrink-0" />
                    </Link>
                  </li>
                ))}
              </ul>
            </>
          )}
        </section>

        <section className={`${card} p-5`}>
          <h2 className="font-bold">Open risks by category</h2>
          <ul className="mt-3 space-y-3">
            {(Object.keys(CATEGORIES) as Category[]).map((category) => {
              const counts = data.risks_by_category[category];
              const words = LEVEL_ORDER.filter((l) => counts[l]).map((l) => `${counts[l]} ${LEVELS[l].short}`);
              return (
                <li key={category}>
                  <div className="flex justify-between gap-3 text-sm">
                    <span className="font-semibold">{CATEGORIES[category]}</span>
                    <span className="text-muted">{words.join(", ") || "None open"}</span>
                  </div>
                  <div aria-hidden className="mt-1 flex h-2.5 gap-0.5 overflow-hidden rounded-full bg-line">
                    {LEVEL_ORDER.map((l) => counts[l] > 0 && (
                      <span key={l} className={BAR[l]} style={{ width: `${(counts[l] / mostRisks) * 100}%` }} />
                    ))}
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      </div>

      <section className={card}>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line p-5">
          <h2 className="font-bold">Registered AI systems</h2>
          <label className="flex items-center gap-2 text-sm">
            Status
            <select value={filter} onChange={(e) => setFilter(e.target.value)} className="min-h-11 rounded-lg border border-field bg-card px-2">
              <option value="all">All</option>
              {Object.entries(STATUS_LABEL).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
            </select>
          </label>
        </div>
        {shown.length === 0 ? (
          <p className="p-8 text-center text-muted">
            {systems.data.length === 0 ? "No AI systems yet. Register one to start an assessment." : "No systems have this status."}
          </p>
        ) : (
          <>
          <div aria-hidden className={`hidden gap-3 border-b border-line bg-canvas px-5 py-2 text-xs font-semibold text-muted md:grid ${COLUMNS}`}>
            <span>System</span>
            <span>Coverage</span>
            <span>Overall</span>
            <span>Progress</span>
            <span>Assessment</span>
          </div>
          <ul className="divide-y divide-line">
            {shown.map((system) => (
              <li key={system.id}>
                <Link
                  href={`/systems/${system.id}`}
                  className={`grid gap-3 p-5 transition-colors hover:bg-canvas ${COLUMNS}`}
                >
                  <span className="min-w-0">
                    <span className="block font-semibold break-words">{system.name}</span>
                    <span className="block text-sm text-muted">{system.industry}</span>
                  </span>
                  <Coverage coverage={system.coverage} />
                  <span><LevelBadge level={system.overall_level} /></span>
                  <Progress done={system.actions_done} total={system.actions_total} />
                  <span className="text-sm">
                    <span className="block font-semibold">{STATUS_LABEL[system.assessment_status]}</span>
                    {system.next_review_date && (
                      <span className={system.review_overdue ? "font-semibold text-high" : "text-muted"}>
                        {system.review_overdue ? "Overdue " : "Review "}
                        {formatDate(system.next_review_date)}
                      </span>
                    )}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
          </>
        )}
      </section>
    </div>
  );
}
