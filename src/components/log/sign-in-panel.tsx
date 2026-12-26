import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ChevronRight, Eye, EyeOff, KeyRound, Search, ShieldCheck } from "lucide-react";
import { PASSCODE_MIN, type LogParticipant } from "@/lib/activity-log";
import { GoogleButton } from "./google-auth";
import { changePasscodeFn, listParticipantsFn, signInFn } from "@/lib/activity-log.functions";
import { CLUB_NAME, initials } from "@/lib/format";
import { cn } from "@/lib/utils";

const inputClass =
  "h-12 w-full rounded-sm border border-input bg-background/70 px-3 text-base font-semibold text-foreground outline-hidden placeholder:text-muted-foreground focus:ring-2 focus:ring-ring";
const primaryButton =
  "h-12 w-full rounded-sm bg-gold-gradient px-6 text-sm font-bold text-gold-foreground  disabled:opacity-60";

function PasscodeField({
  id,
  label,
  value,
  onChange,
  autoComplete,
  hint,
}: {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  autoComplete: "current-password" | "new-password";
  hint?: string;
}) {
  const [visible, setVisible] = useState(false);
  return (
    <div>
      <label htmlFor={id} className="text-sm font-bold">{label}</label>
      <div className="relative mt-2">
        <input
          id={id}
          type={visible ? "text" : "password"}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          autoComplete={autoComplete}
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          maxLength={128}
          className={cn(inputClass, "pr-12")}
        />
        <button
          type="button"
          onClick={() => setVisible((current) => !current)}
          aria-label={visible ? `Hide ${label.toLowerCase()}` : `Show ${label.toLowerCase()}`}
          className="absolute right-1 top-1 flex size-10 items-center justify-center rounded-md text-muted-foreground hover:text-foreground"
        >
          {visible ? <EyeOff className="size-5" aria-hidden /> : <Eye className="size-5" aria-hidden />}
        </button>
      </div>
      {hint ? <p className="mt-1 text-xs text-muted-foreground">{hint}</p> : null}
    </div>
  );
}

export function SignInPanel() {
  const queryClient = useQueryClient();
  const loadParticipants = useServerFn(listParticipantsFn);
  const signIn = useServerFn(signInFn);
  const participants = useQuery({ queryKey: ["log", "participants"], queryFn: () => loadParticipants() });
  const [search, setSearch] = useState("");
  const [picked, setPicked] = useState<LogParticipant | null>(null);
  const [passcode, setPasscode] = useState("");
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (input: { participantId: string; passcode: string }) => signIn({ data: input }),
    onSuccess: async (result) => {
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setPasscode("");
      await queryClient.invalidateQueries({ queryKey: ["log"] });
    },
    onError: () => setError("Something went wrong. Please try again."),
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!picked) return;
    if (!passcode) {
      setError("Enter your passcode.");
      return;
    }
    setError(null);
    mutation.mutate({ participantId: picked.id, passcode });
  };

  if (!picked) {
    const query = search.trim().toLowerCase();
    const matches = (participants.data ?? []).filter((person) => person.name.toLowerCase().includes(query));
    return (
      <div className="space-y-4">
        <section aria-labelledby="google-sign-in-heading" className="rounded-sm border border-border bg-card p-4 sm:p-6">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary-glow">Already connected?</p>
          <h2 id="google-sign-in-heading" className="mt-1 font-display text-2xl font-extrabold uppercase leading-none">Use Google</h2>
          <p className="mt-2 text-sm text-muted-foreground">If you connected Google after your one-time passcode, you can sign in without choosing your name.</p>
          <div className="mt-4"><GoogleButton mode="sign-in" /></div>
        </section>
        <section aria-labelledby="pick-heading" className="rounded-sm border border-border bg-card p-4  sm:p-6">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary-glow">Step 1 of 2</p>
        <h2 id="pick-heading" className="mt-1 font-display text-3xl font-extrabold uppercase leading-none">Who are you?</h2>
        <label className="relative mt-4 block">
          <span className="sr-only">Search for your name</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden />
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search for your name"
            className={cn(inputClass, "pl-9")}
          />
        </label>
        {participants.isPending ? (
          <p className="mt-4 text-sm text-muted-foreground">Loading names…</p>
        ) : participants.isError ? (
          <div className="mt-4 text-sm">
            <p className="text-destructive">The names didn't load.</p>
            <button type="button" onClick={() => participants.refetch()} className="mt-2 font-bold text-primary-glow underline">
              Try again
            </button>
          </div>
        ) : matches.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">No name matches that search.</p>
        ) : (
          <ul aria-label="Participants" className="mt-3 max-h-[26rem] divide-y divide-border overflow-y-auto rounded-sm border border-border">
            {matches.map((person) => (
              <li key={person.id}>
                <button
                  type="button"
                  onClick={() => {
                    setPicked(person);
                    setError(null);
                  }}
                  className="grid min-h-14 w-full grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 px-3 py-2 text-left hover:bg-accent"
                >
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-sm bg-accent font-display text-base font-bold" aria-hidden>
                    {initials(person.name)}
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-bold">{person.name}</span>
                    <span className="block truncate text-xs text-muted-foreground">{CLUB_NAME[person.club]}</span>
                  </span>
                  <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden />
                </button>
              </li>
            ))}
          </ul>
        )}
        </section>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="rounded-sm border border-border bg-card p-4  sm:p-6">
      <p className="text-xs font-bold uppercase tracking-[0.2em] text-primary-glow">Step 2 of 2</p>
      <h2 className="mt-1 font-display text-3xl font-extrabold uppercase leading-none">Enter your passcode</h2>
      <div className="mt-4 grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-3 rounded-sm border border-border bg-background/40 p-3">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-sm bg-primary-gradient font-display text-lg font-bold text-primary-foreground" aria-hidden>
          {initials(picked.name)}
        </span>
        <span className="min-w-0">
          <span className="block truncate font-bold">{picked.name}</span>
          <span className="block truncate text-xs text-muted-foreground">{CLUB_NAME[picked.club]}</span>
        </span>
        <button
          type="button"
          onClick={() => {
            setPicked(null);
            setPasscode("");
            setError(null);
          }}
          className="h-10 shrink-0 rounded-sm border border-border px-4 text-sm font-bold hover:bg-accent"
        >
          Not you?
        </button>
      </div>
      <div className="mt-4">
        <PasscodeField
          id="passcode"
          label="Passcode"
          value={passcode}
          onChange={setPasscode}
          autoComplete="current-password"
          hint="First time? Use the one-time passcode your organiser gave you."
        />
      </div>
      {error ? <p role="alert" className="mt-3 text-sm font-semibold text-destructive">{error}</p> : null}
      <button type="submit" disabled={mutation.isPending} className={cn(primaryButton, "mt-5")}>
        {mutation.isPending ? "Checking…" : "Sign in"}
      </button>
    </form>
  );
}

export function ChangePasscodePanel({ name }: { name: string }) {
  const queryClient = useQueryClient();
  const changePasscode = useServerFn(changePasscodeFn);
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);

  const mutation = useMutation({
    mutationFn: (input: { current: string; next: string }) => changePasscode({ data: input }),
    onSuccess: async (result) => {
      if (!result.ok) {
        setError(result.error);
        return;
      }
      await queryClient.invalidateQueries({ queryKey: ["log"] });
    },
    onError: () => setError("Something went wrong. Please try again."),
  });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!current) return setError("Enter your one-time passcode.");
    if (next.length < PASSCODE_MIN) return setError(`Your new passcode needs at least ${PASSCODE_MIN} characters.`);
    if (next !== confirm) return setError("The two new passcodes don't match.");
    if (next === current) return setError("Choose a passcode that differs from the one-time one.");
    setError(null);
    mutation.mutate({ current, next });
  };

  return (
    <form onSubmit={submit} noValidate className="rounded-sm border border-border bg-card p-4  sm:p-6">
      <div className="flex items-center gap-2 text-gold">
        <KeyRound className="size-5 shrink-0" aria-hidden />
        <p className="text-xs font-bold uppercase tracking-[0.2em]">One more step, {name.split(" ")[0]}</p>
      </div>
      <h2 className="mt-1 font-display text-3xl font-extrabold uppercase leading-none">Choose your own passcode</h2>
      <p className="mt-2 text-sm text-muted-foreground">
        The one-time passcode only works to get you in. Pick one only you know, at least {PASSCODE_MIN} characters.
      </p>
      <div className="mt-4 space-y-4">
        <PasscodeField id="current-passcode" label="One-time passcode" value={current} onChange={setCurrent} autoComplete="current-password" />
        <PasscodeField id="new-passcode" label="New passcode" value={next} onChange={setNext} autoComplete="new-password" hint={`At least ${PASSCODE_MIN} characters. A short phrase works well.`} />
        <PasscodeField id="confirm-passcode" label="Repeat new passcode" value={confirm} onChange={setConfirm} autoComplete="new-password" />
      </div>
      {error ? <p role="alert" className="mt-3 text-sm font-semibold text-destructive">{error}</p> : null}
      <button type="submit" disabled={mutation.isPending} className={cn(primaryButton, "mt-5")}>
        {mutation.isPending ? "Saving…" : "Save passcode and continue"}
      </button>
      <p className="mt-3 flex items-start gap-2 text-xs text-muted-foreground">
        <ShieldCheck className="mt-0.5 size-4 shrink-0 text-success" aria-hidden />
        Changing it signs you out on any other phone or computer.
      </p>
    </form>
  );
}
