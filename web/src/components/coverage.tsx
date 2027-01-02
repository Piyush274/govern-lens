import { Plus } from "lucide-react";
import { CATEGORIES, type Category, type OverallLevel, type Risk } from "@/lib/types";
import { card, LevelBadge, LEVELS } from "./ui";

const SHORT: Record<Category, string> = { bias: "Bias", privacy: "Priv", transparency: "Tran", security: "Sec" };

/** One cell per risk category, so gaps in an assessment are visible at a glance. */
export function Coverage({ coverage }: { coverage: Record<Category, OverallLevel> }) {
  return (
    <ul className="flex gap-1">
      {(Object.keys(CATEGORIES) as Category[]).map((category) => {
        const { short, tone, Icon } = LEVELS[coverage[category]];
        const text = `${CATEGORIES[category]}: ${short}`;
        return (
          <li key={category} title={text} className={`flex w-10 flex-col items-center gap-0.5 rounded-md py-1 ${tone}`}>
            <Icon aria-hidden className="size-4" />
            <span aria-hidden className="text-[11px] font-bold leading-none">
              {SHORT[category]}
            </span>
            <span className="sr-only">{text}</span>
          </li>
        );
      })}
    </ul>
  );
}

/** The same four categories at full size, with a direct way to fill a gap. */
export function CategoryTiles({
  coverage,
  risks,
  onAdd,
}: {
  coverage: Record<Category, OverallLevel>;
  risks: Risk[];
  onAdd: (category: Category) => void;
}) {
  return (
    <ul aria-label="Assessment coverage" className="grid grid-cols-2 gap-3 xl:grid-cols-4">
      {(Object.keys(CATEGORIES) as Category[]).map((category) => {
        const count = risks.filter((r) => r.category === category).length;
        return (
          <li key={category} className={`${card} flex flex-col items-start gap-2 p-4`}>
            <span className="text-sm font-bold">{CATEGORIES[category]}</span>
            <LevelBadge level={coverage[category]} />
            <span className="mt-auto flex w-full flex-wrap items-center justify-between gap-x-2">
              <span className="text-xs text-muted">{count === 1 ? "1 risk" : `${count} risks`}</span>
              <button
                type="button"
                onClick={() => onAdd(category)}
                className="inline-flex min-h-11 items-center gap-1 rounded-lg px-2 text-sm font-semibold text-primary hover:bg-tint"
              >
                <Plus aria-hidden className="size-4" /> Add risk
                <span className="sr-only"> for {CATEGORIES[category]}</span>
              </button>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
