import { useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Copy, KeyRound, Pencil, RefreshCw, UserPlus } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { addParticipantSchema, type AdminParticipant } from "@/lib/admin";
import {
  adminAddParticipantFn,
  adminDisconnectGoogleFn,
  adminEditParticipantFn,
  adminParticipantsFn,
  adminRecalculateFn,
  adminResetPasscodeFn,
  adminSetActiveFn,
  adminSetApprovedFn,
} from "@/lib/admin.functions";
import { CLUB_NAME } from "@/lib/format";
import type { Club } from "@/lib/placeholder-data";
import { cn } from "@/lib/utils";
import { card, ClubPicker, dangerButton, dialogClass, heading, inputClass, LoadState, Notice, smallButton, useAdminAction, useAdminQuery, useNotice } from "./shared";

type Issued = { name: string; passcode: string };

export function ParticipantsTab() {
  const loadPeople = useServerFn(adminParticipantsFn);
  const resetPasscode = useServerFn(adminResetPasscodeFn);
  const setApproved = useServerFn(adminSetApprovedFn);
  const disconnectGoogle = useServerFn(adminDisconnectGoogleFn);
  const setActive = useServerFn(adminSetActiveFn);
  const recalculate = useServerFn(adminRecalculateFn);
  const people = useAdminQuery(["participants"], () => loadPeople());
  const { message, setMessage } = useNotice();
  const [issued, setIssued] = useState<Issued | null>(null);
  const [editing, setEditing] = useState<AdminParticipant | null>(null);
  const [search, setSearch] = useState("");

  const reset = useAdminAction((participantId: string) => resetPasscode({ data: { participantId } }), {
    setMessage,
    done: (result) => {
      setIssued({ name: result.name, passcode: result.passcode });
      return null;
    },
  });
  const disconnect = useAdminAction((participantId: string) => disconnectGoogle({ data: { participantId } }), {
    setMessage,
    done: () => "Google disconnected.",
  });
  const approve = useAdminAction((input: { participantId: string; approved: boolean }) => setApproved({ data: input }), {
    setMessage,
    done: () => "Saved.",
  });
  const activate = useAdminAction((input: { participantId: string; active: boolean }) => setActive({ data: input }), {
    setMessage,
    done: () => "Saved.",
  });
  const recalc = useAdminAction(() => recalculate(), {
    setMessage,
    done: (result) => `Badges recalculated: ${result.awarded} awarded, ${result.withdrawn} withdrawn.`,
  });

  const busy = reset.isPending || approve.isPending || activate.isPending || disconnect.isPending;
  const list = people.data?.participants ?? [];
  const wanted = search.trim().toLowerCase();
  const shown = wanted ? list.filter((person) => person.name.toLowerCase().includes(wanted)) : list;

  return (
    <div className="space-y-4">
      <Notice message={message} />
      <AddParticipant onIssued={setIssued} setMessage={setMessage} />

      <section aria-labelledby="people-heading" className={card}>
        <div className="grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3">
          <h2 id="people-heading" className={heading}>Participants</h2>
          <button type="button" onClick={() => recalc.mutate(undefined)} disabled={recalc.isPending} className={smallButton}>
            <RefreshCw className="size-4" aria-hidden />
            Recalculate badges
          </button>
        </div>
        <p className="mt-1 text-xs text-muted-foreground">
          People cannot register themselves: only an organiser can add someone. A deactivated person cannot sign in and leaves the public pages, and their results are kept.
        </p>
        <label htmlFor="people-search" className="sr-only">Search participants</label>
        <input id="people-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search by name" className={cn(inputClass, "mt-4")} />
        <LoadState pending={people.isPending} failed={people.isError} />
        {people.data ? (
          <>
            <p className="mt-3 text-xs text-muted-foreground">
              {shown.length} of {list.length} shown
            </p>
            <ul className="mt-2 divide-y divide-border rounded-sm border border-border">
              {shown.map((person) => (
                <PersonRow
                  key={person.id}
                  person={person}
                  busy={busy}
                  onEdit={() => setEditing(person)}
                  onReset={() => reset.mutate(person.id)}
                  onDisconnect={() => disconnect.mutate(person.id)}
                  onApprove={() => approve.mutate({ participantId: person.id, approved: !person.approved })}
                  onActive={() => activate.mutate({ participantId: person.id, active: !person.active })}
                />
              ))}
            </ul>
          </>
        ) : null}
      </section>

      {editing ? <EditParticipant key={editing.id} person={editing} onClose={() => setEditing(null)} setMessage={setMessage} /> : null}

      <Dialog open={issued !== null} onOpenChange={(open) => (open ? undefined : setIssued(null))}>
        <DialogContent className={dialogClass}>
          <DialogHeader className="text-left">
            <DialogTitle className={heading}>One-time passcode</DialogTitle>
            <DialogDescription>
              For {issued?.name}. It is shown only now, so pass it on before closing. They must choose their own passcode when they first sign in.
            </DialogDescription>
          </DialogHeader>
          <p data-testid="issued-passcode" className="mt-4 select-all rounded-sm border border-gold/50 bg-gold/10 p-4 text-center font-mono text-2xl font-bold tracking-widest text-gold">
            {issued?.passcode}
          </p>
          <button type="button" onClick={() => issued && navigator.clipboard?.writeText(issued.passcode)} className={cn(smallButton, "mt-4 w-full")}>
            <Copy className="size-4" aria-hidden />
            Copy
          </button>
        </DialogContent>
      </Dialog>
    </div>
  );
}

function PersonRow(props: { person: AdminParticipant; busy: boolean; onEdit: () => void; onReset: () => void; onDisconnect: () => void; onApprove: () => void; onActive: () => void }) {
  const { person, busy } = props;
  const passcode = person.passcode === "own" ? "Own passcode" : person.passcode === "one-time" ? "One-time passcode" : "No passcode";
  const pill = "rounded-sm px-2.5 py-1 text-[0.65rem] font-bold uppercase tracking-wider";
  return (
    <li data-testid="admin-person" className="px-3 py-3">
      <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
        <div className="min-w-0">
          <p className="truncate font-bold">{person.name}</p>
          <p className="text-xs text-muted-foreground">
            {CLUB_NAME[person.club]} · {passcode} · {person.googleLinked ? "Google connected" : "Google not connected"} · {person.daysLogged} {person.daysLogged === 1 ? "day" : "days"} logged
          </p>
        </div>
        <div className="flex shrink-0 flex-col items-end gap-1 sm:flex-row">
          {person.active ? null : <span className={cn(pill, "bg-destructive/15 text-destructive")}>Deactivated</span>}
          <span className={cn(pill, person.approved ? "bg-success/15 text-success" : "bg-destructive/15 text-destructive")}>
            {person.approved ? "Approved" : "Not approved"}
          </span>
        </div>
      </div>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button type="button" onClick={props.onEdit} disabled={busy} aria-label={`Edit ${person.name}`} className={smallButton}>
          <Pencil className="size-4" aria-hidden />
          Edit
        </button>
        <button type="button" onClick={props.onReset} disabled={busy} aria-label={`Reset passcode for ${person.name}`} className={smallButton}>
          <KeyRound className="size-4" aria-hidden />
          Reset passcode
        </button>
        {person.googleLinked ? (
          <button type="button" onClick={props.onDisconnect} disabled={busy} aria-label={`Disconnect Google for ${person.name}`} className={smallButton}>
            Disconnect Google
          </button>
        ) : null}
        <button type="button" onClick={props.onApprove} disabled={busy} aria-label={`${person.approved ? "Remove approval for" : "Approve"} ${person.name}`} className={smallButton}>
          {person.approved ? "Remove approval" : "Approve"}
        </button>
        <button type="button" onClick={props.onActive} disabled={busy} aria-label={`${person.active ? "Deactivate" : "Reactivate"} ${person.name}`} className={person.active ? dangerButton : smallButton}>
          {person.active ? "Deactivate" : "Reactivate"}
        </button>
      </div>
    </li>
  );
}

function EditParticipant({ person, onClose, setMessage }: { person: AdminParticipant; onClose: () => void; setMessage: (message: string | null) => void }) {
  const editParticipant = useServerFn(adminEditParticipantFn);
  const [name, setName] = useState(person.name);
  const [club, setClub] = useState<Club>(person.club);
  const [error, setError] = useState<string | null>(null);
  const save = useAdminAction((input: { participantId: string; name: string; club: Club }) => editParticipant({ data: input }), {
    setMessage: setError,
    done: () => {
      setMessage("Saved.");
      onClose();
      return null;
    },
  });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const parsed = addParticipantSchema.safeParse({ name, club });
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? "Check the name.");
    setError(null);
    save.mutate({ participantId: person.id, ...parsed.data });
  };
  return (
    <Dialog open onOpenChange={(open) => (open ? undefined : onClose())}>
      <DialogContent className={dialogClass}>
        <DialogHeader className="text-left">
          <DialogTitle className={heading}>Edit participant</DialogTitle>
          <DialogDescription>Change the name or club. Their results and passcode stay as they are.</DialogDescription>
        </DialogHeader>
        <form onSubmit={submit} noValidate className="mt-2 space-y-4">
          <div>
            <label htmlFor="edit-name" className="text-sm font-bold">Full name</label>
            <input id="edit-name" value={name} onChange={(event) => setName(event.target.value)} maxLength={60} autoComplete="off" className={cn(inputClass, "mt-2")} />
          </div>
          <ClubPicker value={club} onChange={setClub} />
          {error ? <p role="alert" className="text-sm font-semibold text-destructive">{error}</p> : null}
          <button type="submit" disabled={save.isPending} className={cn(smallButton, "w-full")}>
            {save.isPending ? "Saving…" : "Save changes"}
          </button>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function AddParticipant({ onIssued, setMessage }: { onIssued: (issued: Issued) => void; setMessage: (message: string | null) => void }) {
  const addParticipant = useServerFn(adminAddParticipantFn);
  const [name, setName] = useState("");
  const [club, setClub] = useState<Club>("MCR");
  const [error, setError] = useState<string | null>(null);
  const add = useAdminAction((input: { name: string; club: Club }) => addParticipant({ data: input }), {
    setMessage: (text) => (text ? setError(text) : setMessage(null)),
    done: (result) => {
      setName("");
      onIssued({ name: result.name, passcode: result.passcode });
      return null;
    },
  });
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const parsed = addParticipantSchema.safeParse({ name, club });
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? "Check the name.");
    setError(null);
    add.mutate(parsed.data);
  };
  return (
    <form onSubmit={submit} noValidate className={card}>
      <h2 className={cn(heading, "flex items-center gap-2")}>
        <UserPlus className="size-6 shrink-0 text-gold" aria-hidden />
        Add participant
      </h2>
      <div className="mt-4 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto]">
        <div>
          <label htmlFor="new-name" className="text-sm font-bold">Full name</label>
          <input id="new-name" value={name} onChange={(event) => setName(event.target.value)} maxLength={60} autoComplete="off" className={cn(inputClass, "mt-2")} />
        </div>
        <ClubPicker value={club} onChange={setClub} />
      </div>
      {error ? <p role="alert" className="mt-3 text-sm font-semibold text-destructive">{error}</p> : null}
      <button type="submit" disabled={add.isPending} className={cn(smallButton, "mt-4 w-full sm:w-auto")}>
        {add.isPending ? "Adding…" : "Add and issue passcode"}
      </button>
    </form>
  );
}
