import { useState, type FormEvent } from "react";
import { Info, Trash2 } from "lucide-react";
import { CATEGORY_META } from "@/components/category-meta";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { saveDayEntry } from "@/lib/activity-store";
import { ENTRY_LIMITS } from "@/lib/challenge";
import { dayLabel, fmt } from "@/lib/format";
import type { Athlete } from "@/lib/leaderboards";
import type { CategoryKey } from "@/lib/placeholder-data";
import { CATEGORY_KEYS, parseEntryValue, type DayValues, type ProfileDay } from "@/lib/profiles";
import { cn } from "@/lib/utils";

type Props = {
  athlete: Athlete;
  day: ProfileDay | null;
  onClose: () => void;
  onSaved: (message: string) => void;
};

export function EntryEditor({ athlete, day, onClose, onSaved }: Props) {
  return (
    <Dialog open={day !== null} onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent className="max-h-[92dvh] w-[calc(100%-1.5rem)] overflow-y-auto rounded-2xl border-border bg-card p-5 sm:p-6">
        {day ? <EntryForm key={day.date} athlete={athlete} day={day} onClose={onClose} onSaved={onSaved} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function EntryForm({ athlete, day, onClose, onSaved }: Props & { day: ProfileDay }) {
  const [text, setText] = useState<Record<CategoryKey, string>>({
    steps: day.values.steps > 0 ? String(day.values.steps) : "",
    cardio: day.values.cardio > 0 ? String(day.values.cardio) : "",
    lifts: day.values.lifts > 0 ? String(day.values.lifts) : "",
  });
  const [errors, setErrors] = useState<Partial<Record<CategoryKey, string>>>({});
  const label = dayLabel(day.date);

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const values: DayValues = { steps: 0, cardio: 0, lifts: 0 };
    const found: Partial<Record<CategoryKey, string>> = {};
    for (const key of CATEGORY_KEYS) {
      const parsed = parseEntryValue(key, text[key]);
      if (parsed.ok) values[key] = parsed.value;
      else found[key] = parsed.error;
    }
    setErrors(found);
    if (Object.keys(found).length > 0) return;
    saveDayEntry(athlete.id, day.date, values);
    onSaved(`Entry for ${label} ${day.logged ? "updated" : "added"}.`);
    onClose();
  };

  const remove = () => {
    saveDayEntry(athlete.id, day.date, { steps: 0, cardio: 0, lifts: 0 });
    onSaved(`Entry for ${label} removed.`);
    onClose();
  };

  return (
    <form onSubmit={submit} noValidate>
      <DialogHeader className="text-left">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary-glow">{athlete.name}</p>
        <DialogTitle className="font-display text-3xl font-extrabold uppercase italic leading-none">
          {day.logged ? "Edit entry" : "Add entry"} · {label}
        </DialogTitle>
        <DialogDescription>
          Enter the totals for the whole day. Leave a box empty if you did none.
        </DialogDescription>
      </DialogHeader>

      <div className="mt-5 space-y-4">
        {CATEGORY_KEYS.map((key) => {
          const meta = CATEGORY_META[key];
          const Icon = meta.icon;
          const error = errors[key];
          const id = `entry-${key}`;
          return (
            <div key={key}>
              <label htmlFor={id} className="flex items-center gap-2 text-sm font-bold">
                <span className={cn("flex size-7 items-center justify-center rounded-lg", meta.tint, meta.text)} aria-hidden>
                  <Icon className="size-4" />
                </span>
                {meta.field}
              </label>
              <input
                id={id}
                type="text"
                inputMode="numeric"
                autoComplete="off"
                placeholder="0"
                value={text[key]}
                onChange={(event) => setText((current) => ({ ...current, [key]: event.target.value }))}
                aria-invalid={error ? true : undefined}
                aria-describedby={`${id}-hint`}
                className={cn(
                  "mt-2 h-12 w-full rounded-lg border bg-background/70 px-3 font-display text-2xl font-bold tabular-nums text-foreground outline-hidden focus:ring-2 focus:ring-ring",
                  error ? "border-destructive" : "border-input",
                )}
              />
              <p id={`${id}-hint`} className={cn("mt-1 text-xs", error ? "font-semibold text-destructive" : "text-muted-foreground")}>
                {error ?? `Up to ${fmt(ENTRY_LIMITS[key])} ${meta.unit} a day`}
              </p>
            </div>
          );
        })}
      </div>

      <p className="mt-5 flex items-start gap-2 rounded-lg border border-gold/30 bg-gold/10 p-3 text-xs text-gold">
        <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
        Preview only: changes update this page and the leaderboards straight away, but are not stored yet and reset when the page reloads.
      </p>

      <div className="mt-5 flex flex-col gap-2 sm:flex-row-reverse">
        <button type="submit" className="h-12 rounded-full bg-gold-gradient px-6 text-sm font-bold text-gold-foreground shadow-gold sm:h-11">
          Save entry
        </button>
        <button type="button" onClick={onClose} className="h-12 rounded-full border border-border px-6 text-sm font-bold text-foreground hover:bg-accent sm:h-11">
          Cancel
        </button>
        {day.logged ? (
          <button type="button" onClick={remove} className="inline-flex h-12 items-center justify-center gap-2 rounded-full px-4 text-sm font-bold text-destructive hover:bg-destructive/10 sm:mr-auto sm:h-11">
            <Trash2 className="size-4" aria-hidden />
            Remove entry
          </button>
        ) : null}
      </div>
    </form>
  );
}
