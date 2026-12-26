import { CATEGORY_META } from "@/components/category-meta";
import { dayLabel } from "@/lib/format";
import { CATEGORY_KEYS, type ProfileDay } from "@/lib/profiles";
import { cn } from "@/lib/utils";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

export function ActivityCalendar({
  days,
  today,
  onSelect,
}: {
  days: ProfileDay[];
  today: string;
  onSelect: (day: ProfileDay) => void;
}) {
  const first = days[0];
  // Monday-first grid: Sunday (0) sits in the last column.
  const offset = first ? (new Date(`${first.date}T12:00:00Z`).getUTCDay() + 6) % 7 : 0;
  return (
    <div>
      <div className="grid grid-cols-7 gap-1 text-center text-[0.6rem] font-bold uppercase tracking-wider text-muted-foreground sm:gap-1.5 sm:text-xs">
        {WEEKDAYS.map((name) => (
          <span key={name}>{name}</span>
        ))}
      </div>
      <div className="mt-1.5 grid grid-cols-7 gap-1 sm:gap-1.5">
        {Array.from({ length: offset }, (_, index) => (
          <span key={`blank-${index}`} aria-hidden />
        ))}
        {days.map((day) => {
          const won = CATEGORY_KEYS.some((key) => day.ranks[key] === 1 && day.points[key] > 0);
          const status = day.future ? "not open yet" : day.logged ? `${day.dayPoints} points` : "no entry";
          return (
            <button
              key={day.date}
              type="button"
              disabled={day.future}
              onClick={() => onSelect(day)}
              aria-label={`${dayLabel(day.date)}: ${status}${day.future ? "" : ". Edit entry"}`}
              className={cn(
                "flex aspect-square min-h-11 flex-col items-center justify-center gap-0.5 rounded-lg border text-center transition-colors",
                day.future && "border-transparent bg-background/30 text-muted-foreground/50",
                !day.future && !day.logged && "border-dashed border-border bg-background/40 text-muted-foreground hover:border-primary-glow/60",
                day.logged && !won && "border-transparent bg-accent text-foreground hover:bg-primary/40",
                won && "border-gold/60 bg-gold/15 text-gold hover:bg-gold/25",
                day.date === today && "ring-2 ring-primary-glow",
              )}
            >
              <span className="font-display text-lg font-extrabold leading-none sm:text-xl">{day.day}</span>
              <span className="flex h-1.5 gap-0.5" aria-hidden>
                {CATEGORY_KEYS.map((key) =>
                  day.values[key] > 0 ? <span key={key} className={cn("size-1.5 rounded-full", CATEGORY_META[key].dot)} /> : null,
                )}
              </span>
              <span className="hidden text-[0.6rem] font-bold tabular-nums leading-none text-muted-foreground sm:block">
                {day.logged ? `${day.dayPoints} pts` : "\u00a0"}
              </span>
            </button>
          );
        })}
      </div>
      <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-2 text-xs text-muted-foreground">
        {CATEGORY_KEYS.map((key) => (
          <li key={key} className="flex items-center gap-1.5">
            <span className={cn("size-2 rounded-full", CATEGORY_META[key].dot)} aria-hidden />
            {CATEGORY_META[key].label}
          </li>
        ))}
        <li className="flex items-center gap-1.5">
          <span className="size-3 rounded border border-gold/60 bg-gold/15" aria-hidden />
          Category win
        </li>
        <li className="flex items-center gap-1.5">
          <span className="size-3 rounded border border-dashed border-border" aria-hidden />
          No entry
        </li>
      </ul>
    </div>
  );
}
