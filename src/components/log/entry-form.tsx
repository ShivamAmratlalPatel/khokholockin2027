import { useEffect, useRef, useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Award, CheckCircle2, ChevronLeft, ChevronRight, ImagePlus, LogOut, Trash2 } from "lucide-react";
import { CATEGORY_META } from "@/components/category-meta";
import { BadgeGrid } from "@/components/profile/badge-grid";
import { GoogleConnectPanel } from "./google-auth";
import { supabase } from "@/integrations/supabase/client";
import { canEditEntryDate, defaultLogDate, isFutureEntryDate, type LogEntry, type LogParticipant } from "@/lib/activity-log";
import { getMyEntriesFn, saveEntryFn, signOutFn } from "@/lib/activity-log.functions";
import { ENTRY_LIMITS } from "@/lib/challenge";
import { EVIDENCE_ACCEPT, validateEvidenceFile } from "@/lib/evidence";
import { CLUB_NAME, dayLabel, fmt, initials } from "@/lib/format";
import { LONDON_TIME_ZONE, MIN_DATE, addDays } from "@/lib/leaderboards";
import type { CategoryKey } from "@/lib/placeholder-data";
import { CATEGORY_KEYS, dayKey, parseEntryValue } from "@/lib/profiles";
import { cn } from "@/lib/utils";

const WEEKDAYS = ["M", "T", "W", "T", "F", "S", "S"];
const DAYS = Array.from({ length: 31 }, (_, index) => dayKey(index + 1));
// Monday-first grid: Sunday (0) sits in the last column.
const OFFSET = (new Date(`${MIN_DATE}T12:00:00Z`).getUTCDay() + 6) % 7;

const savedAt = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", {
    timeZone: LONDON_TIME_ZONE,
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));

export function EntryForm({ participant, googleLinked }: { participant: LogParticipant; googleLinked: boolean }) {
  const queryClient = useQueryClient();
  const loadEntries = useServerFn(getMyEntriesFn);
  const signOut = useServerFn(signOutFn);
  const [now] = useState(() => new Date());
  const latest = defaultLogDate(now);
  const [date, setDate] = useState(() => defaultLogDate(now));
  const editable = canEditEntryDate(date, now);
  const [savedFor, setSavedFor] = useState<string | null>(null);
  const entries = useQuery({ queryKey: ["log", "entries"], queryFn: () => loadEntries() });

  const signOutMutation = useMutation({
    mutationFn: () => signOut(),
    onSettled: async () => {
      // Clear the OAuth session too, or the Google bridge could sign the person straight back in.
      await supabase.auth.signOut().catch(() => undefined);
      queryClient.removeQueries({ queryKey: ["log", "entries"] });
      await queryClient.invalidateQueries({ queryKey: ["log", "me"] });
    },
  });

  const signedOut = entries.data && !entries.data.ok;
  const saved = entries.data?.ok ? entries.data.entries : [];
  const byDate = new Map(saved.map((entry) => [entry.date, entry]));
  const entry = byDate.get(date);
  const badges = entries.data?.ok ? entries.data.badges : [];
  const earnedKey = badges.filter((badge) => badge.earned).map((badge) => badge.id).join(",");
  const known = useRef<Set<string> | null>(null);
  const [unlocked, setUnlocked] = useState<string[]>([]);

  // Compare with the last load: anything newly earned is announced, anything lost just disappears.
  useEffect(() => {
    if (!entries.data?.ok) return;
    const earned = entries.data.badges.filter((badge) => badge.earned);
    const before = known.current;
    known.current = new Set(earned.map((badge) => badge.id));
    if (before) setUnlocked(earned.filter((badge) => !before.has(badge.id)).map((badge) => badge.name));
  }, [earnedKey, entries.data]);

  return (
    <div className="space-y-4">
      <section aria-label="Signed in" className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-sm border border-border bg-card p-3  sm:p-4">
        <span className="flex size-11 shrink-0 items-center justify-center rounded-sm bg-primary-gradient font-display text-xl font-bold text-primary-foreground" aria-hidden>
          {initials(participant.name)}
        </span>
        <div className="min-w-0">
          <p className="truncate font-bold">{participant.name}</p>
          <p className="truncate text-xs text-muted-foreground">{CLUB_NAME[participant.club]} · signed in</p>
        </div>
        <button
          type="button"
          onClick={() => signOutMutation.mutate()}
          disabled={signOutMutation.isPending}
          className="inline-flex h-10 shrink-0 items-center gap-1.5 rounded-sm border border-border px-4 text-sm font-bold hover:bg-accent"
        >
          <LogOut className="size-4" aria-hidden />
          Sign out
        </button>
      </section>

      <GoogleConnectPanel linked={googleLinked} />

      <section aria-labelledby="day-heading" className="rounded-sm border border-border bg-card p-3  sm:p-5">
        <div className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-2">
          <button
            type="button"
            onClick={() => setDate(addDays(date, -1))}
            disabled={date <= MIN_DATE}
            aria-label="Previous day"
            className="flex size-11 items-center justify-center rounded-sm border border-border hover:bg-accent disabled:opacity-40"
          >
            <ChevronLeft className="size-5" aria-hidden />
          </button>
          <div className="min-w-0 text-center">
            <p className="text-[0.65rem] font-bold uppercase tracking-[0.18em] text-primary-glow">Day</p>
            <h2 id="day-heading" data-testid="selected-day" className="truncate font-display text-3xl font-extrabold uppercase leading-none">
              {dayLabel(date)}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => setDate(addDays(date, 1))}
            disabled={date >= latest}
            aria-label="Next day"
            className="flex size-11 items-center justify-center rounded-sm border border-border hover:bg-accent disabled:opacity-40"
          >
            <ChevronRight className="size-5" aria-hidden />
          </button>
        </div>

        <div className="mt-4 grid grid-cols-7 gap-1 text-center text-[0.6rem] font-bold uppercase text-muted-foreground" aria-hidden>
          {WEEKDAYS.map((name, index) => (
            <span key={`${name}-${index}`}>{name}</span>
          ))}
        </div>
        <div className="mt-1 grid grid-cols-7 gap-1">
          {Array.from({ length: OFFSET }, (_, index) => (
            <span key={`blank-${index}`} aria-hidden />
          ))}
          {DAYS.map((day, index) => {
            const has = byDate.has(day);
            const closed = isFutureEntryDate(day, now);
            const locked = !closed && !canEditEntryDate(day, now);
            return (
              <button
                key={day}
                type="button"
                disabled={closed}
                onClick={() => setDate(day)}
                aria-pressed={day === date}
                aria-label={`${dayLabel(day)}${has ? ", entry saved" : closed ? ", not open yet" : locked ? ", editing closed" : ", no entry"}`}
                className={cn(
                  "relative flex h-11 items-center justify-center rounded-sm border font-display text-lg font-extrabold transition-colors",
                  closed && "border-transparent text-muted-foreground/40",
                  locked && !has && "border-border/60 text-muted-foreground/60",
                  !closed && !locked && !has && "border-dashed border-border text-muted-foreground hover:border-primary-glow/60",
                  has && "border-transparent bg-accent text-foreground",
                  day === date && "border-solid border-gold bg-gold/15 text-gold",
                )}
              >
                {index + 1}
                {has ? <span className="absolute bottom-1 size-1 rounded-sm bg-success" aria-hidden /> : null}
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          {now.getTime() < Date.parse(`${MIN_DATE}T00:00:00Z`)
            ? "Logging opens on 1 January. Future dates are locked."
            : "You can add or change today and yesterday only. Earlier days stay visible but are read-only."}
        </p>
      </section>

      {entries.isPending ? (
        <p className="rounded-sm border border-border bg-card p-5 text-sm text-muted-foreground">Loading your entries…</p>
      ) : entries.isError || signedOut ? (
        <div className="rounded-sm border border-border bg-card p-5 text-sm">
          <p className="text-destructive">{signedOut ? "You've been signed out. Sign in again to carry on." : "Your entries didn't load."}</p>
          <button
            type="button"
            onClick={() => (signedOut ? queryClient.invalidateQueries({ queryKey: ["log"] }) : entries.refetch())}
            className="mt-2 font-bold text-primary-glow underline"
          >
            {signedOut ? "Sign in" : "Try again"}
          </button>
        </div>
      ) : (
        <DayFields
          key={`${date}:${entry?.updatedAt ?? "new"}`}
          date={date}
          entry={entry}
          editable={editable}
          saved={savedFor === date}
          onSavedChange={(saved) => setSavedFor(saved ? date : null)}
        />
      )}

      {unlocked.length > 0 ? (
        <p role="status" data-testid="badge-unlocked" className="flex items-start gap-2 rounded-sm border border-gold/50 bg-gold/15 p-4 text-sm font-bold text-gold">
          <Award className="mt-0.5 size-5 shrink-0" aria-hidden />
          <span>New {unlocked.length === 1 ? "badge" : "badges"} unlocked: {unlocked.join(", ")}</span>
        </p>
      ) : null}

      {badges.length > 0 ? (
        <section aria-labelledby="my-badges-heading" className="rounded-sm border border-border bg-card p-4  sm:p-6">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary-glow">
            {badges.filter((badge) => badge.earned).length} of {badges.length} earned
          </p>
          <h2 id="my-badges-heading" className="mb-4 mt-1 font-display text-3xl font-extrabold uppercase leading-none">Your badges</h2>
          <BadgeGrid badges={badges} narrow />
          <p className="mt-4 text-xs text-muted-foreground">Badges are worked out again every time a result is saved or changed.</p>
        </section>
      ) : null}
    </div>
  );
}

function DayFields({
  date,
  entry,
  editable,
  saved,
  onSavedChange,
}: {
  date: string;
  entry: LogEntry | undefined;
  editable: boolean;
  saved: boolean;
  onSavedChange: (saved: boolean) => void;
}) {
  const queryClient = useQueryClient();
  const saveEntry = useServerFn(saveEntryFn);
  const [text, setText] = useState<Record<CategoryKey, string>>({
    steps: entry ? String(entry.steps) : "",
    cardio: entry ? String(entry.cardio) : "",
    lifts: entry ? String(entry.lifts) : "",
  });
  const [errors, setErrors] = useState<Partial<Record<CategoryKey, string>>>({});
  const [evidenceErrors, setEvidenceErrors] = useState<Partial<Record<CategoryKey, string>>>({});
  const [failure, setFailure] = useState<string | null>(null);
  const [photos, setPhotos] = useState<Record<CategoryKey, File | null>>({
    steps: null,
    cardio: null,
    lifts: null,
  });
  const [removed, setRemoved] = useState<Record<CategoryKey, boolean>>({
    steps: false,
    cardio: false,
    lifts: false,
  });
  const [previews, setPreviews] = useState<Record<CategoryKey, string | null>>({
    steps: entry?.evidence.steps ?? null,
    cardio: entry?.evidence.cardio ?? null,
    lifts: entry?.evidence.lifts ?? null,
  });
  const localUrls = useRef<Record<CategoryKey, string | null>>({
    steps: null,
    cardio: null,
    lifts: null,
  });
  const fileInputs = useRef<Partial<Record<CategoryKey, HTMLInputElement | null>>>({});

  useEffect(
    () => () => {
      for (const key of CATEGORY_KEYS) {
        const url = localUrls.current[key];
        if (url) URL.revokeObjectURL(url);
      }
    },
    [],
  );

  const choosePhoto = (key: CategoryKey, file: File | undefined) => {
    if (!file) return;
    const problem = validateEvidenceFile(file);
    if (problem) {
      setEvidenceErrors((current) => ({ ...current, [key]: problem }));
      return;
    }
    const previous = localUrls.current[key];
    if (previous) URL.revokeObjectURL(previous);
    const url = URL.createObjectURL(file);
    localUrls.current[key] = url;
    setPhotos((current) => ({ ...current, [key]: file }));
    setRemoved((current) => ({ ...current, [key]: false }));
    setPreviews((current) => ({ ...current, [key]: url }));
    setEvidenceErrors((current) => {
      const next = { ...current };
      delete next[key];
      return next;
    });
    onSavedChange(false);
  };

  const removePhoto = (key: CategoryKey) => {
    const previous = localUrls.current[key];
    if (previous) URL.revokeObjectURL(previous);
    localUrls.current[key] = null;
    setPhotos((current) => ({ ...current, [key]: null }));
    setRemoved((current) => ({ ...current, [key]: true }));
    setPreviews((current) => ({ ...current, [key]: null }));
    onSavedChange(false);
  };

  const mutation = useMutation({
    mutationFn: (form: FormData) => saveEntry({ data: form }),
    onSuccess: async (result) => {
      if (!result.ok) {
        setFailure(result.error);
        await queryClient.invalidateQueries({ queryKey: ["log", "me"] });
        await queryClient.invalidateQueries({ queryKey: ["log", "entries"] });
        return;
      }
      onSavedChange(true);
      void queryClient.invalidateQueries({ queryKey: ["results"] });
      await queryClient.invalidateQueries({ queryKey: ["log", "entries"] });
    },
    onError: () => setFailure("The entry didn't save. Check your connection and try again."),
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!editable) return;
    const values: Record<CategoryKey, number> = { steps: 0, cardio: 0, lifts: 0 };
    const found: Partial<Record<CategoryKey, string>> = {};
    for (const key of CATEGORY_KEYS) {
      const parsed = parseEntryValue(key, text[key]);
      if (parsed.ok) values[key] = parsed.value;
      else found[key] = parsed.error;
    }
    setErrors(found);
    setFailure(null);
    onSavedChange(false);
    if (Object.keys(found).length > 0) return;

    const form = new FormData();
    form.set("date", date);
    form.set("steps", String(values.steps));
    form.set("cardio", String(values.cardio));
    form.set("lifts", String(values.lifts));
    for (const key of CATEGORY_KEYS) {
      const file = photos[key];
      if (file) form.set(`${key}Evidence`, file, file.name);
      if (removed[key] && !file) form.set(`remove-${key}`, "true");
    }
    mutation.mutate(form);
  };

  return (
    <form
      onSubmit={submit}
      noValidate
      className="rounded-sm border border-border bg-card p-4  sm:p-6"
    >
      <p
        data-testid="entry-status"
        className={cn(
          "rounded-sm border px-3 py-2 text-xs font-semibold",
          entry
            ? "border-success/40 bg-success/10 text-success"
            : "border-border bg-background/40 text-muted-foreground",
        )}
      >
        {!editable
          ? `${entry ? "Saved entry · " : ""}Editing is closed for this day. Activity must be logged by the end of the following day to count.`
          : entry
            ? `Your saved entry is loaded · last saved ${savedAt(entry.updatedAt)}. Saving changes it.`
            : "Nothing saved for this day yet."}
      </p>

      <div className="mt-4 space-y-4">
        {CATEGORY_KEYS.map((key) => {
          const meta = CATEGORY_META[key];
          const Icon = meta.icon;
          const error = errors[key];
          const evidenceError = evidenceErrors[key];
          const id = `log-${key}`;
          const photoUrl = photos[key]
            ? previews[key]
            : removed[key]
              ? null
              : (entry?.evidence[key] ?? null);
          const hasPhoto = photos[key] !== null || (entry?.evidence[key] != null && !removed[key]);
          return (
            <div key={key}>
              <label
                htmlFor={id}
                className="flex items-center gap-2 font-display text-xl font-bold"
              >
                <span
                  className={cn(
                    "flex size-7 items-center justify-center rounded-sm",
                    meta.tint,
                    meta.text,
                  )}
                  aria-hidden
                >
                  <Icon className="size-4" />
                </span>
                {meta.field}
              </label>
              <input
                id={id}
                type="text"
                inputMode="numeric"
                enterKeyHint="done"
                autoComplete="off"
                placeholder="0"
                maxLength={9}
                disabled={!editable || mutation.isPending}
                value={text[key]}
                onChange={(event) => {
                  setText((current) => ({ ...current, [key]: event.target.value }));
                  if (saved) onSavedChange(false);
                }}
                aria-invalid={error ? true : undefined}
                aria-describedby={`${id}-hint`}
                className={cn(
                  "mt-2 h-16 w-full rounded-sm border bg-background/70 px-4 font-display text-4xl font-bold tabular-nums text-foreground outline-hidden focus:ring-2 focus:ring-ring",
                  error ? "border-destructive" : "border-input",
                )}
              />
              <p
                id={`${id}-hint`}
                className={cn(
                  "mt-1 text-xs",
                  error ? "font-semibold text-destructive" : "text-muted-foreground",
                )}
              >
                {error ?? `Whole day total, up to ${fmt(ENTRY_LIMITS[key])} ${meta.unit}`}
              </p>

              <div className="mt-3 border-l-2 border-border pl-3">
                <input
                  ref={(element) => {
                    fileInputs.current[key] = element;
                  }}
                  id={`${id}-evidence`}
                  type="file"
                  accept={EVIDENCE_ACCEPT}
                  aria-label={`${meta.field} evidence photo`}
                  disabled={!editable || mutation.isPending}
                  className="sr-only"
                  onChange={(event) => {
                    choosePhoto(key, event.target.files?.[0]);
                    event.target.value = "";
                  }}
                />
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    aria-label={`${hasPhoto ? "Replace" : "Add"} ${meta.field.toLowerCase()} evidence`}
                    disabled={!editable || mutation.isPending}
                    onClick={() => fileInputs.current[key]?.click()}
                    className="inline-flex h-10 items-center gap-2 rounded-sm border border-border px-3 text-xs font-bold uppercase tracking-wider hover:bg-accent disabled:opacity-60"
                  >
                    <ImagePlus className="size-4" aria-hidden />
                    {hasPhoto ? "Replace evidence" : "Add evidence"}
                  </button>
                  {photoUrl ? (
                    <a
                      href={photoUrl}
                      aria-label={`View ${meta.field.toLowerCase()} evidence`}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex h-10 items-center rounded-sm border border-border px-3 text-xs font-bold uppercase tracking-wider text-primary-glow hover:bg-accent"
                    >
                      View photo
                    </a>
                  ) : null}
                  {hasPhoto ? (
                    <button
                      type="button"
                      aria-label={`Remove ${meta.field.toLowerCase()} evidence`}
                      disabled={!editable || mutation.isPending}
                      onClick={() => removePhoto(key)}
                      className="inline-flex h-10 items-center gap-1.5 rounded-sm px-2 text-xs font-bold text-muted-foreground hover:text-destructive disabled:opacity-60"
                    >
                      <Trash2 className="size-4" aria-hidden />
                      Remove
                    </button>
                  ) : null}
                </div>
                {photoUrl ? (
                  <div className="mt-2 flex min-w-0 items-center gap-2">
                    <img
                      src={photoUrl}
                      alt={`${meta.field} evidence preview`}
                      className="size-12 shrink-0 rounded-sm border border-border object-cover"
                    />
                    <span className="min-w-0 truncate text-xs text-muted-foreground">
                      {photos[key]?.name ?? "Evidence photo saved"}
                    </span>
                  </div>
                ) : null}
                <p
                  id={`${id}-evidence-hint`}
                  className={cn(
                    "mt-2 text-xs",
                    evidenceError ? "font-semibold text-destructive" : "text-muted-foreground",
                  )}
                >
                  {evidenceError ?? "Optional · JPG, PNG, WebP or HEIC · up to 10 MB"}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      {failure ? (
        <p role="alert" className="mt-4 text-sm font-semibold text-destructive">
          {failure}
        </p>
      ) : null}
      <div role="status" aria-live="polite">
        {saved && !failure ? (
          <p className="save-confirmation mt-4 flex items-center gap-2 border-l-2 border-success pl-3 text-sm font-bold text-success">
            <CheckCircle2 className="size-4 shrink-0" aria-hidden />
            Saved for {dayLabel(date)}.
          </p>
        ) : null}
      </div>

      <button
        type="submit"
        disabled={!editable || mutation.isPending}
        className="mt-5 h-14 w-full uppercase tracking-wider rounded-sm bg-gold-gradient px-6 text-base font-bold text-gold-foreground  disabled:opacity-60"
      >
        {!editable ? "Editing closed" : mutation.isPending ? "Saving…" : entry ? "Update entry" : "Save entry"}
      </button>
    </form>
  );
}
