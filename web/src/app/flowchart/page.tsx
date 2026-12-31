import { ShieldCheck } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { buttonClass, card } from "@/components/ui";

export const metadata: Metadata = { title: "How an AI system gets governed" };

type Tone = "team" | "app" | "loop";

interface Step {
  n?: number;
  tone: Tone;
  x: number;
  y: number;
  title: string;
  lines: [string, string];
}

const TEAM = 80;
const APP = 290;

// Listed in order: the same data draws the chart and the list shown on small screens.
const STEPS: Step[] = [
  { n: 1, tone: "team", x: 25, y: TEAM, title: "Register system", lines: ["Name, purpose,", "industry and users"] },
  { n: 2, tone: "app", x: 25, y: APP, title: "Open a record", lines: ["Four risk areas", "waiting to be assessed"] },
  { n: 3, tone: "team", x: 198, y: TEAM, title: "Assess risks", lines: ["Describe each one,", "rate Low to High"] },
  { n: 4, tone: "app", x: 198, y: APP, title: "Recommend", lines: ["Mitigation, human", "oversight and review"] },
  { n: 5, tone: "team", x: 371, y: TEAM, title: "Do the actions", lines: ["Tick each one off", "when it is done"] },
  { n: 6, tone: "app", x: 544, y: APP, title: "Check coverage", lines: ["Bias, privacy,", "transparency, security"] },
  { tone: "loop", x: 544, y: TEAM, title: "Fill the gaps", lines: ["Record a risk for", "each missing area"] },
  { n: 7, tone: "team", x: 717, y: TEAM, title: "Sign off", lines: ["A person completes", "the assessment"] },
  { n: 8, tone: "app", x: 890, y: APP, title: "Set review date", lines: ["30, 90 or 180 days", "by open risk level"] },
  { n: 9, tone: "app", x: 1063, y: APP, title: "Watch the date", lines: ["Dashboard shows", "overdue reviews"] },
  { n: 10, tone: "loop", x: 1063, y: TEAM, title: "Reassess", lines: ["Review the risks", "and actions again"] },
];

const LINKS: { d: string; loop?: boolean }[] = [
  { d: "M100,170 V288" },
  { d: "M175,335 H186 V125 H196" },
  { d: "M273,170 V288" },
  { d: "M348,335 H420 V172" },
  { d: "M475,170 V335 H542" },
  { d: "M595,290 V172", loop: true },
  { d: "M645,170 V288" },
  { d: "M694,335 H792 V172" },
  { d: "M867,125 H965 V288" },
  { d: "M1040,335 H1061" },
  { d: "M1138,290 V172", loop: true },
  { d: "M1138,80 V44 H273 V78", loop: true },
];

const LABELS: { x: number; y: number; text: string; loop?: boolean; anchor?: "middle" | "end" }[] = [
  { x: 586, y: 220, text: "Gaps", loop: true, anchor: "end" },
  { x: 654, y: 220, text: "Check again" },
  { x: 743, y: 326, text: "All four", anchor: "middle" },
  { x: 874, y: 116, text: "Signed off" },
  { x: 1129, y: 220, text: "Due", loop: true, anchor: "end" },
  { x: 705, y: 36, text: "Review due: assess again", loop: true, anchor: "middle" },
];

const BOX: Record<Tone, { rect: string; title: string; body: string }> = {
  team: { rect: "fill-card stroke-ink", title: "fill-ink", body: "fill-muted" },
  app: { rect: "fill-primary stroke-primary", title: "fill-white", body: "fill-white" },
  loop: { rect: "fill-medium-tint stroke-medium [stroke-dasharray:5_4]", title: "fill-medium", body: "fill-ink" },
};

const SCHEDULE = [
  { level: "High", days: 30, tone: "bg-high-tint text-high" },
  { level: "Medium", days: 90, tone: "bg-medium-tint text-medium" },
  { level: "Low", days: 180, tone: "bg-low-tint text-low" },
];

function Chart() {
  return (
    <svg
      viewBox="0 0 1240 410"
      role="img"
      aria-label="Flowchart of the ten governance steps. The same steps are listed in text below."
      className="h-auto w-full"
    >
      <defs>
        {["ink", "medium"].map((colour) => (
          <marker key={colour} id={`head-${colour}`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth="7" markerHeight="7" orient="auto">
            <path d="M0,0 L10,5 L0,10 z" className={colour === "ink" ? "fill-ink" : "fill-medium"} />
          </marker>
        ))}
      </defs>

      <rect x="4" y="8" width="1232" height="190" rx="12" className="fill-card stroke-line" />
      <text x="18" y="32" className="fill-ink text-[15px] font-bold">Your team</text>
      <rect x="4" y="230" width="1232" height="172" rx="12" className="fill-tint stroke-line" />
      <text x="290" y="256" className="fill-primary text-[15px] font-bold">GovernLens</text>

      {LINKS.map(({ d, loop }) => (
        <path
          key={d}
          d={d}
          fill="none"
          strokeWidth="1.6"
          strokeDasharray={loop ? "5 4" : undefined}
          className={loop ? "stroke-medium" : "stroke-ink"}
          markerEnd={`url(#head-${loop ? "medium" : "ink"})`}
        />
      ))}

      {LABELS.map(({ x, y, text, loop, anchor }) => (
        <text key={text} x={x} y={y} textAnchor={anchor} className={`text-[12px] font-bold ${loop ? "fill-medium" : "fill-ink"}`}>
          {text}
        </text>
      ))}

      {STEPS.map(({ n, tone, x, y, title, lines }) => (
        <g key={title}>
          <rect x={x} y={y} width="150" height="90" rx="10" strokeWidth="1.5" className={BOX[tone].rect} />
          <text x={x + 12} y={y + 30} className={`text-[14px] font-bold ${BOX[tone].title}`}>{title}</text>
          {lines.map((line, i) => (
            <text key={line} x={x + 12} y={y + 52 + i * 17} className={`text-[11.5px] ${BOX[tone].body}`}>{line}</text>
          ))}
          {n && (
            <>
              <circle cx={x + 2} cy={y + 2} r="12" strokeWidth="1.5" className="fill-card stroke-ink" />
              <text x={x + 2} y={y + 6} textAnchor="middle" className="fill-ink text-[11px] font-bold">{n}</text>
            </>
          )}
        </g>
      ))}
    </svg>
  );
}

export default function FlowchartPage() {
  return (
    <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-10">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <p className="flex items-center gap-2 text-lg font-bold">
          <ShieldCheck aria-hidden className="size-6 text-primary" /> GovernLens
        </p>
        <Link href="/" className={buttonClass("secondary")}>Open the app</Link>
      </div>

      <h1 className="text-2xl font-bold sm:text-3xl">How an AI system gets governed</h1>
      <p className="mt-1 mb-6 text-muted">GovernLens keeps the record and suggests the actions. People make the decisions.</p>

      <div className="hidden lg:block">
        <Chart />
      </div>

      <ol className="space-y-2 lg:sr-only">
        {STEPS.map(({ n, tone, title, lines }) => (
          <li key={title} className={`${card} p-4 ${tone === "loop" ? "border-dashed border-medium bg-medium-tint" : ""}`}>
            <p className="text-xs font-bold text-muted">
              {tone === "app" ? "GovernLens" : "Your team"}
              {tone === "loop" && " · only when needed"}
            </p>
            <p className="font-bold">{n ? `${n}. ` : ""}{title}</p>
            <p className="text-sm text-muted">{lines.join(" ")}</p>
          </li>
        ))}
      </ol>

      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <section className={`${card} p-5`}>
          <h2 className="font-bold">How often a system is reviewed</h2>
          <p className="mb-3 text-sm text-muted">Set by the highest risk still open.</p>
          <ul className="grid grid-cols-3 gap-2">
            {SCHEDULE.map(({ level, days, tone }) => (
              <li key={level} className={`rounded-lg p-3 ${tone}`}>
                <p className="text-sm font-bold">{level}</p>
                <p className="text-xl font-bold">{days}</p>
                <p className="text-xs font-semibold">days</p>
              </li>
            ))}
          </ul>
        </section>
        <section className="rounded-xl bg-ink p-5 text-white">
          <h2 className="font-bold">People affected, such as job applicants</h2>
          <p className="mt-2 text-sm">
            The recommended actions protect them: tell them AI is used, let them ask for a human review, and for high
            risks have a named person check every output before a decision.
          </p>
        </section>
      </div>

      <p className="mt-4 text-sm text-muted">
        Recommendations come from a fixed rule list, not a language model. Adding or changing a risk, or changing what the system is for,
        reopens the assessment. GovernLens records what people report; it does not inspect the AI system itself.
      </p>
    </main>
  );
}
