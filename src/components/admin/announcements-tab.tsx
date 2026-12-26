import { useState, type FormEvent } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Megaphone, Pencil, Trash2 } from "lucide-react";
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
import { Switch } from "@/components/ui/switch";
import { announcementSchema, type AdminAnnouncement, type AnnouncementInput } from "@/lib/admin";
import { adminAnnouncementsFn, adminDeleteAnnouncementFn, adminSaveAnnouncementFn } from "@/lib/admin.functions";
import { cn } from "@/lib/utils";
import { card, dangerButton, dialogClass, heading, inputClass, LoadState, Notice, smallButton, useAdminAction, useAdminQuery, useNotice, when } from "./shared";

const EMPTY = { id: undefined as string | undefined, title: "", body: "", published: true };

export function AnnouncementsTab() {
  const loadAnnouncements = useServerFn(adminAnnouncementsFn);
  const saveAnnouncement = useServerFn(adminSaveAnnouncementFn);
  const deleteAnnouncement = useServerFn(adminDeleteAnnouncementFn);
  const list = useAdminQuery(["announcements"], () => loadAnnouncements());
  const { message, setMessage } = useNotice();
  const [draft, setDraft] = useState(EMPTY);
  const [error, setError] = useState<string | null>(null);
  const [deleting, setDeleting] = useState<AdminAnnouncement | null>(null);

  const save = useAdminAction((input: AnnouncementInput) => saveAnnouncement({ data: input }), {
    setMessage: (text) => (text === "Announcement saved." || text === null ? setMessage(text) : setError(text)),
    done: () => {
      setDraft(EMPTY);
      return "Announcement saved.";
    },
  });
  const remove = useAdminAction((id: string) => deleteAnnouncement({ data: { id } }), { setMessage, done: () => "Announcement deleted." });

  const submit = (event: FormEvent) => {
    event.preventDefault();
    const parsed = announcementSchema.safeParse({ ...(draft.id ? { id: draft.id } : {}), title: draft.title, body: draft.body, published: draft.published });
    if (!parsed.success) return setError(parsed.error.issues[0]?.message ?? "Check the announcement.");
    setError(null);
    save.mutate(parsed.data);
  };
  const toggle = (item: AdminAnnouncement) => save.mutate({ id: item.id, title: item.title, body: item.body, published: !item.published });

  return (
    <div className="space-y-4">
      <Notice message={message} />
      <form onSubmit={submit} noValidate className={card}>
        <h2 className={cn(heading, "flex items-center gap-2")}>
          <Megaphone className="size-6 shrink-0 text-gold" aria-hidden />
          {draft.id ? "Edit announcement" : "New announcement"}
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">Published announcements appear on the home page for everyone, newest first.</p>
        <div className="mt-4 space-y-4">
          <div>
            <label htmlFor="news-title" className="text-sm font-bold">Title</label>
            <input id="news-title" value={draft.title} onChange={(event) => setDraft((current) => ({ ...current, title: event.target.value }))} maxLength={120} className={cn(inputClass, "mt-2")} />
          </div>
          <div>
            <label htmlFor="news-body" className="text-sm font-bold">Message</label>
            <textarea
              id="news-body"
              value={draft.body}
              onChange={(event) => setDraft((current) => ({ ...current, body: event.target.value }))}
              maxLength={2000}
              rows={4}
              className={cn(inputClass, "mt-2 h-auto py-3 font-medium")}
            />
          </div>
          <div className="flex items-center gap-3">
            <Switch id="news-published" checked={draft.published} onCheckedChange={(published) => setDraft((current) => ({ ...current, published }))} />
            <label htmlFor="news-published" className="text-sm font-bold">Show on the home page</label>
          </div>
        </div>
        {error ? <p role="alert" className="mt-3 text-sm font-semibold text-destructive">{error}</p> : null}
        <div className="mt-4 flex flex-wrap gap-2">
          <button type="submit" disabled={save.isPending} className={smallButton}>
            {save.isPending ? "Saving…" : draft.id ? "Save changes" : "Save announcement"}
          </button>
          {draft.id ? (
            <button type="button" className={smallButton} onClick={() => setDraft(EMPTY)}>
              Cancel
            </button>
          ) : null}
        </div>
      </form>

      <section aria-labelledby="news-heading" className={card}>
        <h2 id="news-heading" className={heading}>All announcements</h2>
        <LoadState pending={list.isPending} failed={list.isError} />
        {list.data && list.data.announcements.length === 0 ? <p className="mt-4 text-sm text-muted-foreground">Nothing written yet.</p> : null}
        {list.data && list.data.announcements.length > 0 ? (
          <ul className="mt-4 divide-y divide-border rounded-xl border border-border">
            {list.data.announcements.map((item) => (
              <li key={item.id} data-testid="admin-announcement" className="px-3 py-3">
                <div className="grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2">
                  <p className="min-w-0 truncate font-bold">{item.title}</p>
                  <span className={cn("rounded-full px-2.5 py-1 text-[0.65rem] font-bold uppercase tracking-wider", item.published ? "bg-success/15 text-success" : "bg-muted text-muted-foreground")}>
                    {item.published ? "Published" : "Hidden"}
                  </span>
                </div>
                <p className="mt-1 line-clamp-3 whitespace-pre-line text-sm text-muted-foreground">{item.body}</p>
                <p className="mt-1 text-xs text-muted-foreground">Changed {when(item.updatedAt)}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <button type="button" className={smallButton} aria-label={`Edit ${item.title}`} onClick={() => setDraft({ id: item.id, title: item.title, body: item.body, published: item.published })}>
                    <Pencil className="size-4" aria-hidden />
                    Edit
                  </button>
                  <button type="button" className={smallButton} disabled={save.isPending} aria-label={`${item.published ? "Hide" : "Publish"} ${item.title}`} onClick={() => toggle(item)}>
                    {item.published ? "Hide" : "Publish"}
                  </button>
                  <button type="button" className={dangerButton} aria-label={`Delete ${item.title}`} onClick={() => setDeleting(item)}>
                    <Trash2 className="size-4" aria-hidden />
                    Delete
                  </button>
                </div>
              </li>
            ))}
          </ul>
        ) : null}
      </section>

      <AlertDialog open={deleting !== null} onOpenChange={(open) => (open ? undefined : setDeleting(null))}>
        <AlertDialogContent className={dialogClass}>
          <AlertDialogHeader className="text-left">
            <AlertDialogTitle className={heading}>Delete this announcement?</AlertDialogTitle>
            <AlertDialogDescription>“{deleting?.title}” will be removed for good.</AlertDialogDescription>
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
              Delete announcement
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
