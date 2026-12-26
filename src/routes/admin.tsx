import { createFileRoute, Link } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { LogOut, ShieldCheck } from "lucide-react";
import { z } from "zod";
import { AnnouncementsTab } from "@/components/admin/announcements-tab";
import { AuditTab } from "@/components/admin/audit-tab";
import { ExportTab } from "@/components/admin/export-tab";
import { ParticipantsTab } from "@/components/admin/participants-tab";
import { ResultsTab } from "@/components/admin/results-tab";
import { card, smallButton } from "@/components/admin/shared";
import { AdminSignIn } from "@/components/admin/sign-in";
import { StatsTab } from "@/components/admin/stats-tab";
import { StoryTab } from "@/components/admin/story-tab";
import { WeeklyPostTab } from "@/components/admin/weekly-post-tab";
import { adminSignOutFn, getAdminFn } from "@/lib/admin.functions";
import { defaultLogDate } from "@/lib/activity-log";
import { normaliseDate } from "@/lib/leaderboards";
import { cn } from "@/lib/utils";

const searchSchema = z.object({
  tab: z.string().optional(),
  date: z.string().optional(),
  person: z.string().optional(),
  page: z.number().optional(),
});

export const Route = createFileRoute("/admin")({
  validateSearch: searchSchema,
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

const TABS = [
  { key: "overview", label: "Statistics" },
  { key: "people", label: "Participants" },
  { key: "results", label: "Results" },
  { key: "news", label: "Announcements" },
  { key: "stories", label: "Stories" },
  { key: "weekly", label: "Weekly post" },
  { key: "export", label: "Export" },
  { key: "audit", label: "Audit log" },
] as const;
type TabKey = (typeof TABS)[number]["key"];

function AdminPage() {
  const loadAdmin = useServerFn(getAdminFn);
  const admin = useQuery({ queryKey: ["admin", "me"], queryFn: () => loadAdmin() });
  return (
    <main className="mx-auto max-w-4xl px-4 py-5 sm:py-8">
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

// What the signed-in organiser sees. Hiding it is a convenience only: every action behind it checks the session on the server.
function Dashboard({ username }: { username: string }) {
  const queryClient = useQueryClient();
  const search = Route.useSearch();
  const navigate = Route.useNavigate();
  const signOut = useServerFn(adminSignOutFn);
  const signOutMutation = useMutation({
    mutationFn: () => signOut(),
    onSettled: async () => {
      await queryClient.resetQueries({ queryKey: ["admin", "me"] });
      // Nothing an organiser loaded stays in memory after signing out.
      queryClient.removeQueries({ queryKey: ["admin"], predicate: (query) => query.queryKey[1] !== "me" });
    },
  });
  const tab: TabKey = TABS.find((item) => item.key === search.tab)?.key ?? "overview";
  const page = typeof search.page === "number" && Number.isFinite(search.page) ? search.page : 1;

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

      <nav aria-label="Organiser sections" className="-mx-4 overflow-x-auto px-4">
        <ul className="flex w-max gap-1 rounded-full border border-border bg-card p-1">
          {TABS.map((item) => (
            <li key={item.key}>
              <Link
                to="/admin"
                search={{ tab: item.key }}
                aria-current={tab === item.key ? "page" : undefined}
                className={cn(
                  "inline-flex h-10 items-center whitespace-nowrap rounded-full px-4 text-sm font-bold text-muted-foreground hover:text-foreground",
                  tab === item.key && "bg-primary-gradient text-primary-foreground hover:text-primary-foreground",
                )}
              >
                {item.label}
              </Link>
            </li>
          ))}
        </ul>
      </nav>

      {tab === "overview" ? <StatsTab /> : null}
      {tab === "people" ? <ParticipantsTab /> : null}
      {tab === "results" ? (
        <ResultsTab
          filters={{ date: search.date, person: search.person, page }}
          onFilters={(next) => navigate({ to: ".", search: { tab: "results", date: next.date, person: next.person, page: next.page > 1 ? next.page : undefined } })}
        />
      ) : null}
      {tab === "news" ? <AnnouncementsTab /> : null}
      {tab === "stories" ? (
        <StoryTab
          date={search.date ? normaliseDate(search.date) : defaultLogDate(new Date())}
          onDate={(date) => navigate({ to: ".", search: { tab: "stories", date } })}
        />
      ) : null}
      {tab === "weekly" ? (
        <WeeklyPostTab
          date={search.date ? normaliseDate(search.date) : defaultLogDate(new Date())}
          onDate={(date) => navigate({ to: ".", search: { tab: "weekly", date } })}
        />
      ) : null}
      {tab === "export" ? <ExportTab /> : null}
      {tab === "audit" ? <AuditTab page={page} onPage={(next) => navigate({ to: ".", search: { tab: "audit", page: next > 1 ? next : undefined } })} /> : null}
    </div>
  );
}
