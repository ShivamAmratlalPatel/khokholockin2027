import { CATEGORY_META } from "@/components/category-meta";
import type { CategoryKey } from "@/lib/placeholder-data";
import { cn } from "@/lib/utils";

type ActivityRule = {
  key: CategoryKey;
  title: string;
  measure: string;
  rules: string[];
};

const ACTIVITY_RULES: ActivityRule[] = [
  {
    key: "steps",
    title: "Steps",
    measure: "Daily total · wearable or phone",
    rules: [
      "Steps must be logged by a wearable or your phone.",
      "Upload a screenshot from the tracking app as evidence.",
    ],
  },
  {
    key: "cardio",
    title: "Cardio",
    measure: "Measured in minutes",
    rules: [
      "All forms of cardio count except basic walking, which already counts towards your step goal.",
      "Increased-effort incline walks and hikes count towards cardio.",
      "Upload a Strava or equivalent app screenshot showing the date and time.",
      "A photo or video of you doing the activity in the group chat is also encouraged.",
    ],
  },
  {
    key: "lifts",
    title: "Strength",
    measure: "Measured in repetitions",
    rules: [
      "Use a tracking app where possible. Screenshots of notes or photos of written notes also count.",
      "Track your reps properly. Estimates and guesses are not accepted.",
      "If organisers suspect a result is dishonest, they may ask for video evidence.",
    ],
  },
];

export function ActivityRules() {
  return (
    <section
      id="rules"
      aria-labelledby="activity-rules-heading"
      className="scroll-mt-24 border-y border-border bg-card"
    >
      <div className="grid gap-6 px-5 py-6 sm:px-6 lg:grid-cols-[minmax(0,0.75fr)_minmax(0,2fr)] lg:gap-10 lg:px-8 lg:py-8">
        <div>
          <p className="sport-label text-primary-glow">Before you log</p>
          <h2
            id="activity-rules-heading"
            className="mt-1 font-display text-4xl font-extrabold uppercase leading-none sm:text-5xl"
          >
            Activity rules
          </h2>
          <p className="mt-3 max-w-sm text-sm leading-relaxed text-muted-foreground">
            What counts, how to measure it and what evidence to provide for each daily activity.
          </p>
        </div>
        <div className="min-w-0">
          <div role="note" aria-label="Logging deadline" className="border-l-2 border-gold bg-gold/10 px-4 py-3">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-gold">Main rule</p>
            <p className="mt-1 text-sm font-semibold leading-relaxed text-foreground">
              Log activity by the end of the following day to count. You can add or edit today and yesterday only; after that, the day is locked.
            </p>
          </div>
          <div className="mt-6 grid gap-6 sm:grid-cols-3 sm:gap-5">
          {ACTIVITY_RULES.map((rule, index) => {
            const meta = CATEGORY_META[rule.key];
            const Icon = meta.icon;
            return (
              <article key={rule.key} className={cn("border-t-2 border-current pt-4", meta.text)}>
                <div className="flex items-center justify-between gap-3">
                  <span
                    className={cn("flex size-9 items-center justify-center", meta.tint)}
                    aria-hidden
                  >
                    <Icon className="size-5" />
                  </span>
                  <span className="font-display text-2xl font-bold text-muted-foreground">
                    0{index + 1}
                  </span>
                </div>
                <h3 className="mt-4 font-display text-3xl font-extrabold uppercase leading-none text-foreground">
                  {rule.title}
                </h3>
                <p className="mt-2 text-xs font-bold uppercase tracking-wider">{rule.measure}</p>
                <ul className="mt-4 space-y-3 text-sm leading-relaxed text-muted-foreground">
                  {rule.rules.map((item) => (
                    <li key={item} className="grid grid-cols-[0.5rem_minmax(0,1fr)] gap-2">
                      <span className={cn("mt-2 size-1.5", meta.dot)} aria-hidden />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </article>
            );
          })}
          </div>
        </div>
      </div>
    </section>
  );
}
