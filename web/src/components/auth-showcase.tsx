import { CATEGORIES, type Category, type OverallLevel } from "@/lib/types";
import { card, LevelBadge } from "./ui";

const EXAMPLE: Record<Category, OverallLevel> = {
  bias: "high",
  privacy: "addressed",
  transparency: "medium",
  security: "high",
};

const STEPS = [
  ["Register", "Record what the system decides and who it affects."],
  ["Assess", "Rate bias, privacy, transparency and security."],
  ["Act and sign off", "Track actions and set the next review date."],
];

/** What the product does, shown before sign-in. Wide screens only, so the form stays first on phones. */
export function AuthShowcase() {
  return (
    <aside className="hidden flex-col justify-center bg-primary px-12 py-10 text-white lg:flex xl:px-20">
      <div className="mx-auto w-full max-w-lg">
        <p className="text-3xl leading-tight font-bold text-balance xl:text-4xl">
          Know which AI systems need attention, and why.
        </p>
        <figure className={`${card} mt-8 p-5 text-ink`}>
          <figcaption className="mb-2">
            <span className="block text-xs font-semibold text-muted">Example assessment</span>
            <span className="block font-bold">Recruitment screening assistant</span>
          </figcaption>
          <ul className="divide-y divide-line">
            {(Object.keys(CATEGORIES) as Category[]).map((category) => (
              <li key={category} className="flex items-center justify-between gap-3 py-2.5 text-sm font-semibold">
                {CATEGORIES[category]}
                <LevelBadge level={EXAMPLE[category]} />
              </li>
            ))}
          </ul>
        </figure>
        <ol className="mt-8 space-y-4">
          {STEPS.map(([title, about], index) => (
            <li key={title} className="flex gap-3">
              <span aria-hidden className="flex size-7 shrink-0 items-center justify-center rounded-full bg-white text-sm font-bold text-primary">
                {index + 1}
              </span>
              <span>
                <span className="block font-bold">{title}</span>
                <span className="block text-sm">{about}</span>
              </span>
            </li>
          ))}
        </ol>
      </div>
    </aside>
  );
}
