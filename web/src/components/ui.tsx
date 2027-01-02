import { AlertCircle, CheckCircle2, CircleDashed, ShieldAlert, ShieldCheck, TriangleAlert } from "lucide-react";
import { useId } from "react";
import type { AssessmentStatus, OverallLevel } from "@/lib/types";

const buttonStyles = {
  primary: "bg-primary text-white hover:bg-primary-hover",
  secondary: "border border-line bg-card text-ink hover:bg-canvas",
  danger: "bg-high text-white hover:opacity-90",
  quiet: "text-muted hover:bg-line/60 hover:text-ink",
};

export function buttonClass(variant: keyof typeof buttonStyles = "primary") {
  return `inline-flex min-h-11 items-center justify-center gap-2 rounded-lg px-4 text-sm font-semibold transition-colors disabled:opacity-60 ${buttonStyles[variant]}`;
}

export function Button({
  variant,
  className = "",
  type = "button",
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof buttonStyles }) {
  return <button type={type} className={`${buttonClass(variant)} ${className}`} {...props} />;
}

export const card = "rounded-xl border border-line bg-card";

const control =
  "w-full rounded-lg border border-field bg-card px-3 py-2.5 text-base text-ink aria-[invalid=true]:border-high";

interface FieldProps {
  label: string;
  name: string;
  error?: string;
  hint?: string;
  options?: [string, string][];
  multiline?: boolean;
}

export function Field({
  label, name, error, hint, options, multiline, ...props
}: FieldProps & Omit<React.InputHTMLAttributes<HTMLInputElement>, "name">) {
  const id = useId();
  const described = error || hint ? `${id}-note` : undefined;
  const shared = { id, name, "aria-invalid": !!error, "aria-describedby": described, className: control };
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-semibold">
        {label}
      </label>
      {options ? (
        <select {...shared} {...(props as React.SelectHTMLAttributes<HTMLSelectElement>)}>
          {options.map(([value, text]) => (
            <option key={value} value={value}>{text}</option>
          ))}
        </select>
      ) : multiline ? (
        <textarea rows={4} {...shared} {...(props as React.TextareaHTMLAttributes<HTMLTextAreaElement>)} />
      ) : (
        <input {...shared} {...props} />
      )}
      {described && (
        <p id={described} className={`mt-1.5 text-sm ${error ? "font-medium text-high" : "text-muted"}`}>
          {error ?? hint}
        </p>
      )}
    </div>
  );
}

export function ErrorNote({ message, onRetry }: { message?: string; onRetry?: () => void }) {
  if (!message) return null;
  return (
    <div role="alert" className="flex flex-wrap items-center gap-3 rounded-lg bg-high-tint px-4 py-3 text-sm font-medium text-high">
      <AlertCircle aria-hidden className="size-5 shrink-0" />
      <span>{message}</span>
      {onRetry && <Button variant="secondary" onClick={onRetry}>Try again</Button>}
    </div>
  );
}

export function Loading() {
  return <p role="status" className="py-10 text-center text-muted">Loading…</p>;
}

/* Every level is shown as icon plus words, so meaning never depends on colour. */
export const LEVELS: Record<OverallLevel, { label: string; short: string; tone: string; Icon: typeof ShieldAlert }> = {
  high: { label: "High risk", short: "High", tone: "bg-high-tint text-high", Icon: ShieldAlert },
  medium: { label: "Medium risk", short: "Medium", tone: "bg-medium-tint text-medium", Icon: TriangleAlert },
  low: { label: "Low risk", short: "Low", tone: "bg-low-tint text-low", Icon: ShieldCheck },
  addressed: { label: "All addressed", short: "Addressed", tone: "bg-tint text-primary", Icon: CheckCircle2 },
  not_assessed: { label: "Not assessed", short: "Not assessed", tone: "border border-dashed border-field text-muted", Icon: CircleDashed },
};

export function LevelBadge({ level }: { level: OverallLevel }) {
  const { label, tone, Icon } = LEVELS[level];
  return (
    <span className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold ${tone}`}>
      <Icon aria-hidden className="size-3.5" />
      {label}
    </span>
  );
}

export function Progress({ done, total }: { done: number; total: number }) {
  if (total === 0) return <span className="text-sm text-muted">No actions yet</span>;
  return (
    <span className="block">
      <span className="block text-sm tabular-nums">
        <span className="font-semibold">{done}</span> <span className="text-muted">of {total} actions</span>
      </span>
      <span aria-hidden className="mt-1 block h-1.5 overflow-hidden rounded-full bg-line">
        <span className="block h-full rounded-full bg-primary transition-[width]" style={{ width: `${(done / total) * 100}%` }} />
      </span>
    </span>
  );
}

export const STATUS_LABEL: Record<AssessmentStatus, string> = {
  not_started: "Not started",
  in_progress: "In progress",
  completed: "Completed",
};

export function formatDate(value: string) {
  return new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric" }).format(new Date(value));
}
