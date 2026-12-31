import type { Action } from "@/lib/types";

export function ActionItem({ action, context, onToggle }: { action: Action; context?: string; onToggle: (action: Action) => void }) {
  return (
    <li>
      <label className="flex min-h-11 cursor-pointer items-start gap-3 rounded-lg py-2 hover:bg-canvas">
        <input type="checkbox" checked={action.done} onChange={() => onToggle(action)} className="mt-0.5 size-5 shrink-0 accent-primary" />
        <span className="text-sm">
          <span className={action.done ? "text-muted line-through" : ""}>{action.text}</span>
          {context && <span className="block text-xs text-muted">{context}</span>}
        </span>
      </label>
    </li>
  );
}
