import { CATEGORIES, type Category, type OverallLevel } from "@/lib/types";
import { LEVELS } from "./ui";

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
