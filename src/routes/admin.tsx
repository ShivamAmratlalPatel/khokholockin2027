import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Copy, KeyRound, LogOut, RefreshCw, ShieldCheck, UserPlus } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { ADMIN_PASSWORD_MIN, addParticipantSchema, type AdminParticipant, type AuditEntry } from "@/lib/admin";
import {
  adminAddParticipantFn,
  adminOverviewFn,
  adminRecalculateFn,
  adminResetPasscodeFn,
  adminSetApprovedFn,
  adminSignInFn,
  adminSignOutFn,
  getAdminFn,
} from "@/lib/admin.functions";
import { CLUB_NAME } from "@/lib/format";
import { LONDON_TIME_ZONE } from "@/lib/leaderboards";
import type { Club } from "@/lib/placeholder-data";
import { cn } from "@/lib/utils";

export const Route = createFileRoute("/admin")({
  head: () => ({
    meta: [
      { title: "Organiser area — KHO KHO LOCK IN 2027" },
      { name: "description", content: "Administrator sign-in for the challenge organisers." },
      { name: "robots", content: "noindex" },
      { property: "og:title", content: "Organiser area — KHO KHO LOCK IN 2027" },
      { property: "og:description", content: "Administrator sign-in for the challenge organisers." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: AdminPage,
});

const inputClass =
  "h-12 w-full rounded-lg border border-input bg-background/70 px-3 text-base font-semibold text-foreground outline-hidden placeholder:text-muted-foreground focus:ring-2 focus:ring-ring";
const card = "rounded-2xl border border-border bg-card p-4 shadow-card sm:p-6";
const smallButton = "inline-flex h-10 items-center justify-center gap-1.5 rounded-full border border-border px-4 text-sm font-bold hover:bg-accent disabled:opacity-50";

const ACTIONS: Record<string, string> = {
  "admin.created": "Administrator set up",
  "participant.added": "Added participant",
  "participant.approved": "Approved",
  "participant.unapproved": "Removed approval",
  "participant.passcode_reset": "Reset passcode",
  "achievements.recalculated": "Recalculated achievements",
};

const when = (iso: string) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: LONDON_TIME_ZONE, day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(iso));

function AdminPage() {
  const loadAdmin = useServerFn(getAdminFn);
  const admin = useQuery({ queryKey: ["admin", "me"], queryFn: () => loadAdmin() });
  return (
    <main className="mx-auto max-w-3xl px-4 py-5 sm:py-8">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.24em] text-primary-glow">Organisers only</p>
        <h1 className="mt-1 font-display text-5xl font-extrabold uppercase italic leading-none sm:text-6xl">
          Organiser area<span className="text-gold">.</span>
        </h1>
      </header>
      <div className="mt-6">
        {admin.isPending ? (
          <p className={cn(card, "text-sm text-muted-foreground")}>Loading…</p>
        ) : admin.isError ? (
          <div className={cn(card, "text-sm")}>
            <p className="text-destructive">This page didn't load.</p>
            <button type="button" onClick={() => admin.refetch()} className="mt-2 font-bold text-primary-glow underline">Try again</button>
          </div>
        ) : admin.data ? (
          <Dashboard username={admin.data.username} />
        ) : (
          <AdminSignIn />
        )}
      </div>
    </main>
  );
}

function AdminSignIn() {
  const queryClient = useQueryClient();
  const signIn = useServerFn(adminSignInFn);
  const [username, setUsername] = useState("admin");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const mutation = useMutation({
    mutationFn: (input: { username: string; password: string }) => signIn({ data: input }),
    onSuccess: async (result) => {
      if (!result.ok) return setError(result.error);
      setPassword("");
      await queryClient.invalidateQueries({ queryKey: ["admin"] });
    },
    onError: () => setError("Something went wrong. Please try again."),
  });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (username.trim().length < 3 || !password) return setError("Enter your administrator name and password.");
    setError(null);
    mutation.mutate({ username, password });
  };
  return (
    <form onSubmit={submit} noValidate className={card}>
      <h2 className="font-display text-3xl font-extrabold uppercase italic leading-none">Administrator sign-in</h2>
      <p className="mt-2 text-sm text-muted-foreground">Participants log their activity on the Log page. This sign-in is separate and for organisers only.</p>
      <div className="mt-4 space-y-4">
        <div>
          <label htmlFor="admin-username" className="text-sm font-bold">Administrator name</label>
          <input id="admin-username" value={username} onChange={(event) => setUsername(event.target.value)} autoComplete="username" autoCapitalize="none" maxLength={40} className={cn(inputClass, "mt-2")} />
        </div>
        <div>
          <label htmlFor="admin-password" className="text-sm font-bold">Password</label>
          <input id="admin-password" type="password" value={password} onChange={(event) => setPassword(event.target.value)} autoComplete="current-password" maxLength={200} className={cn(inputClass, "mt-2")} />
          <p className="mt-1 text-xs text-muted-foreground">At least {ADMIN_PASSWORD_MIN} characters.</p>
        </div>
      </div>
      {error ? <p role="alert" className="mt-3 text-sm font-semibold text-destructive">{error}</p> : null}
      <button type="submit" disabled={mutation.isPending} className="mt-5 h-12 w-full rounded-full bg-gold-gradient px-6 text-sm font-bold text-gold-foreground shadow-gold disabled:opacity-60">
        {mutation.isPending ? "Checking…" : "Sign in"}
      </button>
    </form>
  );
}

type Issued = { name: string; passcode: string };

function Dashboard({ username }: { username: string }) {
  const queryClient = useQueryClient();
  const loadOverview = useServerFn(adminOverviewFn);
  const signOut = useServerFn(adminSignOutFn);
  const resetPasscode = useServerFn(adminResetPasscodeFn);
  const setApproved = useServerFn(adminSetApprovedFn);
  const recalculate = useServerFn(adminRecalculateFn);
  const overview = useQuery({ queryKey: ["admin", "overview"], queryFn: () => loadOverview() });
  const [issued, setIssued] = useState<Issued | null>(null);
  const [message, setMessage] = useState<string | null>(null);
  const refresh = () => queryClient.invalidateQueries({ queryKey: ["admin"] });
  const fail = () => setMessage("That didn't work. Please try again.");

  const signOutMutation = useMutation({ mutationFn: () => signOut(), onSettled: refresh });
  const resetMutation = useMutation({
    mutationFn: (participantId: string) => resetPasscode({ data: { participantId } }),
    onSuccess: async (result) => {
      if (result.ok) setIssued({ name: result.name, passcode: result.passcode });
      else setMessage(result.error);
      await refresh();
    },
    onError: fail,
  });
  const approveMutation = useMutation({
    mutationFn: (input: { participantId: string; approved: boolean }) => setApproved({ data: input }),
    onSuccess: async (result) => {
      setMessage(result.ok ? "Saved." : result.error);
      await refresh();
    },
    onError: fail,
  });
  const recalcMutation = useMutation({
    mutationFn: () => recalculate(),
    onSuccess: async (result) => {
      setMessage(result.ok ? `Achievements recalculated: ${result.awarded} awarded, ${result.withdrawn} withdrawn.` : result.error);
      await refresh();
    },
    onError: fail,
  });

  const data = overview.data?.ok ? overview.data : null;
  const busy = resetMutation.isPending || approveMutation.isPending;

  return (
    <div className="space-y-4">
      <section className={cn(card, "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3")}>
        <p className="flex min-w-0 items-center gap-2 text-sm font-bold">
          <ShieldCheck className="size-5 shrink-0 text-success" aria-hidden />
          <span className="truncate">Signed in as {username}</span>
        </p>
        <button type="button" onClick={() => signOutMutation.mutate()} className={smallButton}>
          <LogOut className="size-4" aria-hidden />
          Sign out
        </button>
      </section>

      <div role="status" aria-live="polite">
        {message ? <p className="rounded-xl border border-border bg-background/40 px-4 py-3 text-sm font-semibold">{message}</p> : null}
      </div>

      <AddParticipant onIssued={setIssued} onDone={refresh} />

      <section aria-labelledby="people-heading" className={card}>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <h2 id="people-heading" className="font-display text-3xl font-extrabold uppercase italic leading-none">Participants</h2>
          <button type="button" onClick={() => recalcMutation.mutate()} disabled={recalcMutation.isPending} className={smallButton}>
            <RefreshCw className="size-4" aria-hidden />
            Recalculate badges
          </button>
        </div>
        {overview.isPending ? (
          <p className="mt-4 text-sm text-muted-foreground">Loading…</p>
        ) : !data ? (
          <p className="mt-4 text-sm text-destructive">The list didn't load. Sign in again if this keeps happening.</p>
        ) : (
          <ul className="mt-4 divide-y divide-border rounded-xl border border-border">
            {data.participants.map((person) => (
              <PersonRow
                key={person.id}
                person={person}
                busy={busy}
                onReset={() => resetMutation.mutate(person.id)}
                onApprove={() => approveMutation.mutate({ participantId: person.id, approved: !person.approved })}
              />
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="audit-heading" className={card}>
        <h2 id="audit-heading" className="font-display text-3xl font-extrabold uppercase italic leading-none">Audit log</h2>
        <p className="mt-1 text-xs text-muted-foreground">The 50 most recent administrator changes. Passcodes are never recorded.</p>
        {data && data.audit.length > 0 ? (
          <ol className="mt-4 divide-y divide-border rounded-xl border border-border">
            {data.audit.map((entry) => (
              <AuditRow key={entry.id} entry={entry} />
            ))}
          </ol>
        ) : (
          <p className="mt-4 text-sm text-muted-foreground">Nothing recorded yet.</p>
        )}
      </section>

      <Dialog open={issued !== null} onOpenChange={(open) => (open ? undefined : setIssued(null))}>
        <DialogContent className="w-[calc(100%-1.5rem)] rounded-2xl border-border bg-card p-5 sm:p-6">
          <DialogHeader className="text-left">
            <DialogTitle className="font-display text-3xl font-extrabold uppercase italic leading-none">One-time passcode</DialogTitle>
            <DialogDescription>
              For {issued?.name}. It is shown only now, so pass it on before closing. They must choose their own passcode when they first sign in.
            </DialogDescription>
          </DialogHeader>
          <p data-testid="issued-passcode" className="mt-4 select-all rounded-xl border border-gold/50 bg-gold/10 p-4 text-center font-mono text-2xl font-bold tracking-widest text-gold">
            {issued?.passcode}
          </p>
          <button
            type="button"
            onClick={() => issued && navigator.clipboard?.writeText(issued.passcode)}
            className={cn(smallButton, "mt-4 w-full")}
          >
            <Copy className="size-4" aria-hidden />
            Copy
          </button>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function PersonRow({ person, busy, onReset, onApprove }: { person: AdminParticipant; busy: boolean; onReset: () => void; onApprove: () => void }) {
  const passcode = person.passcode === "own" ? "Own passcode" : person.passcode === "one-time" ? "One-time passcode" : "No passcode";
  return (
    <li data-testid="admin-person" className="px-3 py-3">
      <div className="min-w-0">
        <p className="truncate font-bold">{person.name}</p>
        <p className="truncate text-xs text-muted-foreground">
          {CLUB_NAME[person.club]} · {passcode} · {person.daysLogged} {person.daysLogged === 1 ? "day" : "days"} logged
        </p>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <span className={cn("rounded-full px-2.5 py-1 text-[0.65rem] font-bold uppercase tracking-wider", person.approved ? "bg-success/15 text-success" : "bg-destructive/15 text-destructive")}>
          {person.approved ? "Approved" : "Not approved"}
        </span>
        <button type="button" onClick={onApprove} disabled={busy} aria-label={`${person.approved ? "Remove approval for" : "Approve"} ${person.name}`} className={smallButton}>
          {person.approved ? "Remove approval" : "Approve"}
        </button>
        <button type="button" onClick={onReset} disabled={busy} aria-label={`Reset passcode for ${person.name}`} className={smallButton}>
          <KeyRound className="size-4" aria-hidden />
          Reset passcode
        </button>
      </div>
    </li>
  );
}

function AuditRow({ entry }: { entry: AuditEntry }) {
  return (
    <li data-testid="audit-row" className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 px-3 py-2.5 text-sm">
      <span className="min-w-0">
        <span className="font-bold">{ACTIONS[entry.action] ?? entry.action}</span>
        {entry.target ? <span className="text-muted-foreground"> · {entry.target}</span> : null}
        <span className="block truncate text-xs text-muted-foreground">by {entry.admin}</span>
      </span>
      <span className="shrink-0 text-xs text-muted-foreground">{when(entry.at)}</span>
    </li>
  );
}

function AddParticipant({ onIssued, onDone }: { onIssued: (issued: Issued) => void; onDone: () => void }) {
  const addParticipant = useServerFn(adminAddParticipantFn);
  const [name, setName] = useState("");
  const [club, setClub] = useState<Club>("MCR");
  const [error, setError] = useState<string | null>(null);
  const mutation = useMutation({
    mutationFn: (input: { name: string; club: Club }) => addParticipant({ data: input }),
    onSuccess: (result) => {
      if (!result.ok) return setError(result.error);
      setName("");
      onIssued({ name: result.name, passcode: result.passcode });
      onDone();
    },
    onError: () => setError("That didn't work. Please try again."),
  });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const parsed = addParticipantSchema.safeParse({ name, club });
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? "Check the name.");
    setError(null);
    mutation.mutate(parsed.data);
  };
  return (
    <form onSubmit={submit} noValidate className={card}>
      <h2 className="flex items-center gap-2 font-display text-3xl font-extrabold uppercase italic leading-none">
        <UserPlus className="size-6 shrink-0 text-gold" aria-hidden />
        Add participant
      </h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
        <div>
          <label htmlFor="new-name" className="text-sm font-bold">Full name</label>
          <input id="new-name" value={name} onChange={(event) => setName(event.target.value)} maxLength={60} autoComplete="off" className={cn(inputClass, "mt-2")} />
        </div>
        <fieldset>
          <legend className="text-sm font-bold">Club</legend>
          <div className="mt-2 grid grid-cols-2 gap-1 rounded-lg bg-background/70 p-1">
            {(["MCR", "LEI"] as const).map((key) => (
              <button
                key={key}
                type="button"
                aria-pressed={club === key}
                onClick={() => setClub(key)}
                className={cn("h-10 rounded-md px-3 text-sm font-bold text-muted-foreground", club === key && "bg-primary-gradient text-primary-foreground")}
              >
                {CLUB_NAME[key]}
              </button>
            ))}
          </div>
        </fieldset>
      </div>
      {error ? <p role="alert" className="mt-3 text-sm font-semibold text-destructive">{error}</p> : null}
      <button type="submit" disabled={mutation.isPending} className={cn(smallButton, "mt-4 w-full sm:w-auto")}>
        {mutation.isPending ? "Adding…" : "Add and issue passcode"}
      </button>
    </form>
  );
}
