import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { AdminResult } from "@/lib/admin";
import { LONDON_TIME_ZONE } from "@/lib/leaderboards";
import { cn } from "@/lib/utils";

export const inputClass =
  "h-12 w-full rounded-sm border border-input bg-background/70 px-3 text-base font-semibold text-foreground outline-hidden placeholder:text-muted-foreground focus:ring-2 focus:ring-ring";
export const card = "sport-panel rounded-sm border border-border bg-card p-4 sm:p-6";
export const smallButton =
  "inline-flex min-h-11 items-center justify-center gap-1.5 rounded-sm border border-border px-4 text-sm font-bold hover:bg-accent disabled:opacity-50";
export const dangerButton = cn(smallButton, "border-destructive/50 text-destructive hover:bg-destructive/15");
export const goldButton =
  "inline-flex h-11 items-center justify-center gap-2 rounded-sm bg-gold-gradient px-6 text-sm font-bold text-gold-foreground  disabled:opacity-60";
export const heading = "font-display text-3xl font-extrabold uppercase leading-none";
export const dialogClass = "w-[calc(100%-1.5rem)] rounded-sm border-border bg-card p-5 sm:p-6";

const whenFormat = new Intl.DateTimeFormat("en-GB", { timeZone: LONDON_TIME_ZONE, day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
export const when = (iso: string) => whenFormat.format(new Date(iso));

/** A refused read means the session ended, so the sign-in form comes back. */
export function useAdminQuery<T extends object>(key: readonly unknown[], load: () => Promise<AdminResult<T>>) {
  const queryClient = useQueryClient();
  return useQuery({
    queryKey: ["admin", ...key],
    queryFn: async () => {
      const result = await load();
      if (!result.ok) {
        void queryClient.invalidateQueries({ queryKey: ["admin", "me"] });
        throw new Error(result.error);
      }
      return result;
    },
    retry: false,
  });
}

export function useNotice() {
  const [message, setMessage] = useState<string | null>(null);
  return { message, setMessage };
}

export function Notice({ message }: { message: string | null }) {
  return (
    <div role="status" aria-live="polite">
      {message ? <p className="rounded-sm border border-border bg-background/40 px-4 py-3 text-sm font-semibold">{message}</p> : null}
    </div>
  );
}

/** Runs an administrator action, then reloads everything the organiser area shows. */
export function useAdminAction<I, T extends object>(
  action: (input: I) => Promise<AdminResult<T>>,
  options: { setMessage: (message: string | null) => void; done: (result: { ok: true } & T) => string | null },
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: action,
    onSuccess: async (result) => {
      options.setMessage(result.ok ? options.done(result) : result.error);
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ["admin"] }),
        queryClient.invalidateQueries({ queryKey: ["announcements"] }),
        queryClient.invalidateQueries({ queryKey: ["participants"] }),
        queryClient.invalidateQueries({ queryKey: ["results"] }),
      ]);
    },
    onError: () => options.setMessage("That didn't work. Please try again."),
  });
}

export function LoadState({ pending, failed }: { pending: boolean; failed: boolean }) {
  if (pending) return <p className="mt-4 text-sm text-muted-foreground">Loading…</p>;
  if (failed) return <p role="alert" className="mt-4 text-sm text-destructive">This didn't load. Sign in again if it keeps happening.</p>;
  return null;
}

export function Pager({ page, total, size, onPage }: { page: number; total: number; size: number; onPage: (page: number) => void }) {
  const pages = Math.max(1, Math.ceil(total / size));
  if (pages <= 1) return null;
  return (
    <nav aria-label="Pages" className="mt-4 flex items-center justify-between gap-3">
      <button type="button" className={smallButton} disabled={page <= 1} onClick={() => onPage(page - 1)}>
        Previous
      </button>
      <p className="text-sm text-muted-foreground">
        Page {Math.min(page, pages)} of {pages}
      </p>
      <button type="button" className={smallButton} disabled={page >= pages} onClick={() => onPage(page + 1)}>
        Next
      </button>
    </nav>
  );
}

export function ClubPicker({ value, onChange }: { value: "MCR" | "LEI"; onChange: (club: "MCR" | "LEI") => void }) {
  return (
    <fieldset>
      <legend className="text-sm font-bold">Club</legend>
      <div className="mt-2 grid grid-cols-2 gap-1 rounded-sm bg-background/70 p-1">
        {(["MCR", "LEI"] as const).map((key) => (
          <button
            key={key}
            type="button"
            aria-pressed={value === key}
            onClick={() => onChange(key)}
            className={cn("h-10 rounded-md px-3 text-sm font-bold text-muted-foreground", value === key && "bg-primary-gradient text-primary-foreground")}
          >
            {key === "MCR" ? "Manchester" : "Leicestershire"}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
