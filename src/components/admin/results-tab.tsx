import { useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Camera, Pencil, Trash2 } from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { ADMIN_PAGE_SIZE, correctResultSchema, type AdminResultRow, type ResultCorrection } from "@/lib/admin";
import { adminCorrectResultFn, adminDeleteResultFn, adminParticipantsFn, adminResultsFn } from "@/lib/admin.functions";
import { ENTRY_LIMITS } from "@/lib/challenge";
import { EVIDENCE_CATEGORIES } from "@/lib/evidence";
import { CLUB_NAME, dayLabel, fmt } from "@/lib/format";
import { MAX_DATE, MIN_DATE, isDateKey } from "@/lib/leaderboards";
import { cn } from "@/lib/utils";
import { card, dangerButton, dialogClass, heading, inputClass, LoadState, Notice, Pager, smallButton, useAdminAction, useAdminQuery, useNotice, when } from "./shared";

export type ResultFilters = { date: string | undefined; person: string | undefined; page: number };
const EVERYONE = "everyone";
const EVIDENCE_LABELS = { steps: "Steps", cardio: "Cardio", lifts: "Lifting" } as const;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function ResultsTab({ filters, onFilters }: { filters: ResultFilters; onFilters: (next: ResultFilters) => void }) {
  const loadResults = useServerFn(adminResultsFn);
  const loadPeople = useServerFn(adminParticipantsFn);
  const deleteResult = useServerFn(adminDeleteResultFn);
  // The address bar is not trusted: anything that is not a January day or an id is ignored.
  const date = filters.date && isDateKey(filters.date) && filters.date >= MIN_DATE && filters.date <= MAX_DATE ? filters.date : undefined;
  const person = filters.person && UUID.test(filters.person) ? filters.person : undefined;
  const page = Math.max(1, Math.min(10_000, Math.floor(filters.page)));
  const query = { page, ...(date ? { date } : {}), ...(person ? { participantId: person } : {}) };

  const people = useAdminQuery(["participants"], () => loadPeople());
  const results = useAdminQuery(["results", date ?? "", person ?? "", page], () => loadResults({ data: query }));
  const { message, setMessage } = useNotice();
  const [editing, setEditing] = useState<AdminResultRow | null>(null);
  const [deleting, setDeleting] = useState<AdminResultRow | null>(null);
  const remove = useAdminAction((resultId: string) => deleteResult({ data: { resultId } }), {
    setMessage,
    done: () => "Result deleted. Points and badges were recalculated.",
  });

  return (
    <div className="space-y-4">
      <Notice message={message} />
      <section aria-labelledby="results-heading" className={card}>
        <h2 id="results-heading" className={heading}>Daily results</h2>
        <p className="mt-1 text-xs text-muted-foreground">Every saved day, newest first. Corrections and deletions are written to the audit log.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="results-date" className="text-sm font-bold">Day</label>
            <div className="mt-2 grid grid-cols-[minmax(0,1fr)_auto] gap-2">
              <input
                id="results-date"
                type="date"
                min={MIN_DATE}
                max={MAX_DATE}
                value={date ?? ""}
                onChange={(event) => onFilters({ date: event.target.value || undefined, person, page: 1 })}
                className={inputClass}
              />
              <button type="button" className={cn(smallButton, "h-12")} disabled={!date} onClick={() => onFilters({ date: undefined, person, page: 1 })}>
                All days
              </button>
            </div>
          </div>
          <div>
            <p id="results-person-label" className="text-sm font-bold">Participant</p>
            <Select value={person ?? EVERYONE} onValueChange={(value) => onFilters({ date, person: value === EVERYONE ? undefined : value, page: 1 })}>
              <SelectTrigger aria-labelledby="results-person-label" className="mt-2 h-12 rounded-sm border-input bg-background/70 text-base font-semibold">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={EVERYONE}>Everyone</SelectItem>
                {(people.data?.participants ?? []).map((row) => (
                  <SelectItem key={row.id} value={row.id}>
                    {row.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
        </div>

        <LoadState pending={results.isPending} failed={results.isError} />
        {results.data ? (
          <>
            <p className="mt-4 text-xs text-muted-foreground">
              {fmt(results.data.total)} {results.data.total === 1 ? "result" : "results"}
            </p>
            {results.data.results.length === 0 ? (
              <p className="mt-2 rounded-sm border border-border px-3 py-6 text-center text-sm text-muted-foreground">No results match.</p>
            ) : (
              <ul className="mt-2 divide-y divide-border rounded-sm border border-border">
                {results.data.results.map((row) => (
                  <li key={row.id} data-testid="admin-result" className="px-3 py-3">
                    <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-3">
                      <div className="min-w-0">
                        <p className="truncate font-bold">{row.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {dayLabel(row.date)} · {CLUB_NAME[row.club]} · changed {when(row.updatedAt)}
                        </p>
                      </div>
                      <div className="flex shrink-0 gap-2">
                        <button type="button" className={cn(smallButton, "px-3")} aria-label={`Correct ${row.name} on ${dayLabel(row.date)}`} onClick={() => setEditing(row)}>
                          <Pencil className="size-4" aria-hidden />
                        </button>
                        <button type="button" className={cn(dangerButton, "px-3")} aria-label={`Delete ${row.name} on ${dayLabel(row.date)}`} onClick={() => setDeleting(row)}>
                          <Trash2 className="size-4" aria-hidden />
                        </button>
                      </div>
                    </div>
                    <dl className="mt-2 grid grid-cols-3 gap-2 text-sm">
                      <Figure label="Steps" value={row.steps} tone="text-steps" />
                      <Figure label="Cardio min" value={row.cardio} tone="text-cardio" />
                      <Figure label="Reps" value={row.lifts} tone="text-lifts" />
                    </dl>
                    {EVIDENCE_CATEGORIES.some((key) => row.evidence[key]) ? (
                      <div className="mt-2 flex flex-wrap gap-2">
                        {EVIDENCE_CATEGORIES.map((key) => {
                          const url = row.evidence[key];
                          if (!url) return null;
                          return (
                            <a
                              key={key}
                              href={url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1.5 rounded-sm border border-border px-2 py-1 text-[0.65rem] font-bold uppercase tracking-wider text-primary-glow hover:bg-accent"
                            >
                              <Camera className="size-3.5" aria-hidden />
                              {EVIDENCE_LABELS[key]} photo
                            </a>
                          );
                        })}
                      </div>
                    ) : null}
                  </li>
                ))}
              </ul>
            )}
            <Pager page={page} total={results.data.total} size={ADMIN_PAGE_SIZE} onPage={(next) => onFilters({ date, person, page: next })} />
          </>
        ) : null}
      </section>

      {editing ? <CorrectResult key={editing.id} row={editing} onClose={() => setEditing(null)} setMessage={setMessage} /> : null}

      <AlertDialog open={deleting !== null} onOpenChange={(open) => (open ? undefined : setDeleting(null))}>
        <AlertDialogContent className={dialogClass}>
          <AlertDialogHeader className="text-left">
            <AlertDialogTitle className={heading}>Delete this result?</AlertDialogTitle>
            <AlertDialogDescription>
              {deleting ? `${deleting.name}, ${dayLabel(deleting.date)}: ${fmt(deleting.steps)} steps, ${fmt(deleting.cardio)} cardio minutes, ${fmt(deleting.lifts)} reps.` : ""} It
              cannot be brought back, though the numbers stay in the audit log.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Keep it</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (deleting) remove.mutate(deleting.id);
                setDeleting(null);
              }}
            >
              Delete result
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

function Figure({ label, value, tone }: { label: string; value: number; tone: string }) {
  return (
    <div className="rounded-sm bg-background/50 px-2.5 py-2">
      <dt className="text-[0.65rem] font-bold uppercase tracking-wider text-muted-foreground">{label}</dt>
      <dd className={cn("font-display text-xl font-extrabold leading-none", tone)}>{fmt(value)}</dd>
    </div>
  );
}

const FIELDS = [
  { key: "steps", label: "Steps", max: ENTRY_LIMITS.steps },
  { key: "cardio", label: "Cardio minutes", max: ENTRY_LIMITS.cardio },
  { key: "lifts", label: "Weightlifting reps", max: ENTRY_LIMITS.lifts },
] as const;

function CorrectResult({ row, onClose, setMessage }: { row: AdminResultRow; onClose: () => void; setMessage: (message: string | null) => void }) {
  const correctResult = useServerFn(adminCorrectResultFn);
  const [values, setValues] = useState({ steps: String(row.steps), cardio: String(row.cardio), lifts: String(row.lifts) });
  const [error, setError] = useState<string | null>(null);
  const save = useAdminAction((input: ResultCorrection) => correctResult({ data: input }), {
    setMessage: setError,
    done: () => {
      setMessage("Result corrected. Points and badges were recalculated.");
      onClose();
      return null;
    },
  });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const number = (text: string) => (/^\d+$/.test(text.trim()) ? Number(text.trim()) : Number.NaN);
    const parsed = correctResultSchema.safeParse({ resultId: row.id, steps: number(values.steps), cardio: number(values.cardio), lifts: number(values.lifts) });
    if (!parsed.success) {
      return setError(`Use whole numbers: steps up to ${fmt(ENTRY_LIMITS.steps)}, cardio up to ${fmt(ENTRY_LIMITS.cardio)} minutes, reps up to ${fmt(ENTRY_LIMITS.lifts)}.`);
    }
    setError(null);
    save.mutate(parsed.data);
  };
  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent className={dialogClass}>
        <DialogHeader className="text-left">
          <DialogTitle className={heading}>Correct result</DialogTitle>
          <DialogDescription>
            {row.name}, {dayLabel(row.date)}. The old and new numbers are written to the audit log.
          </DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} noValidate className="mt-2 space-y-4">
          {FIELDS.map((field) => (
            <div key={field.key}>
              <label htmlFor={`correct-${field.key}`} className="text-sm font-bold">{field.label}</label>
              <input
                id={`correct-${field.key}`}
                inputMode="numeric"
                value={values[field.key]}
                onChange={(event) => setValues((current) => ({ ...current, [field.key]: event.target.value }))}
                maxLength={6}
                className={cn(inputClass, "mt-2")}
              />
            </div>
          ))}
          {error ? <p role="alert" className="text-sm font-semibold text-destructive">{error}</p> : null}
          <button type="submit" disabled={save.isPending} className={cn(smallButton, "w-full")}>
            {save.isPending ? "Saving…" : "Save correction"}
          </button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
