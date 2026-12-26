import { useServerFn } from "@tanstack/react-start";
import { ADMIN_PAGE_SIZE } from "@/lib/admin";
import { adminAuditLogFn } from "@/lib/admin.functions";
import { fmt } from "@/lib/format";
import { card, heading, LoadState, Pager, useAdminQuery, when } from "./shared";

const ACTIONS: Record<string, string> = {
  "admin.created": "Administrator set up",
  "participant.added": "Added participant",
  "participant.edited": "Edited participant",
  "participant.approved": "Approved",
  "participant.unapproved": "Removed approval",
  "participant.deactivated": "Deactivated",
  "participant.reactivated": "Reactivated",
  "participant.passcode_reset": "Reset passcode",
  "result.corrected": "Corrected result",
  "result.deleted": "Deleted result",
  "announcement.created": "Wrote announcement",
  "announcement.edited": "Edited announcement",
  "announcement.deleted": "Deleted announcement",
  "export.prepared": "Prepared export",
  "achievements.recalculated": "Recalculated badges",
};

export function AuditTab({ page, onPage }: { page: number; onPage: (page: number) => void }) {
  const loadAudit = useServerFn(adminAuditLogFn);
  const safePage = Math.max(1, Math.min(10_000, Math.floor(page)));
  const log = useAdminQuery(["audit", safePage], () => loadAudit({ data: { page: safePage } }));
  return (
    <section aria-labelledby="audit-heading" className={card}>
      <h2 id="audit-heading" className={heading}>Audit log</h2>
      <p className="mt-1 text-xs text-muted-foreground">Every administrator change, newest first. Passcodes are never recorded.</p>
      <LoadState pending={log.isPending} failed={log.isError} />
      {log.data ? (
        <>
          <p className="mt-4 text-xs text-muted-foreground">{fmt(log.data.total)} recorded</p>
          {log.data.entries.length === 0 ? (
            <p className="mt-2 text-sm text-muted-foreground">Nothing on this page.</p>
          ) : (
            <ol className="mt-2 divide-y divide-border rounded-sm border border-border">
              {log.data.entries.map((entry) => (
                <li key={entry.id} data-testid="audit-row" className="grid grid-cols-[minmax(0,1fr)_auto] gap-3 px-3 py-2.5 text-sm">
                  <span className="min-w-0">
                    <span className="font-bold">{ACTIONS[entry.action] ?? entry.action}</span>
                    {entry.target ? <span className="text-muted-foreground"> · {entry.target}</span> : null}
                    {entry.note ? <span className="block text-xs text-muted-foreground">{entry.note}</span> : null}
                    <span className="block truncate text-xs text-muted-foreground">by {entry.admin}</span>
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground">{when(entry.at)}</span>
                </li>
              ))}
            </ol>
          )}
          <Pager page={safePage} total={log.data.total} size={ADMIN_PAGE_SIZE} onPage={onPage} />
        </>
      ) : null}
    </section>
  );
}
