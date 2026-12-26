import { queryOptions, useSuspenseQuery } from "@tanstack/react-query";
import { Megaphone } from "lucide-react";
import { listAnnouncementsFn } from "@/lib/announcements.functions";
import { LONDON_TIME_ZONE } from "@/lib/leaderboards";

export const announcementsQuery = queryOptions({
  queryKey: ["announcements"],
  queryFn: () => listAnnouncementsFn(),
  staleTime: 60_000,
});

const dateFormat = new Intl.DateTimeFormat("en-GB", { timeZone: LONDON_TIME_ZONE, day: "numeric", month: "short" });

/** Published organiser announcements. Takes no space when there are none. */
export function Announcements() {
  const { data } = useSuspenseQuery(announcementsQuery);
  if (data.length === 0) return null;
  return (
    <section aria-labelledby="announcements-heading" className="rounded-2xl border border-gold/40 bg-card p-4 shadow-card sm:p-5">
      <h2 id="announcements-heading" className="flex items-center gap-2 text-xs font-bold uppercase tracking-[0.22em] text-gold">
        <Megaphone className="size-4 shrink-0" aria-hidden />
        From the organisers
      </h2>
      <ul className="mt-3 space-y-4">
        {data.map((item) => (
          <li key={item.id} data-testid="announcement">
            <div className="grid grid-cols-[minmax(0,1fr)_auto] items-baseline gap-3">
              <h3 className="min-w-0 font-display text-2xl font-extrabold uppercase italic leading-none">{item.title}</h3>
              <time dateTime={item.at} className="shrink-0 text-xs text-muted-foreground">
                {dateFormat.format(new Date(item.at))}
              </time>
            </div>
            <p className="mt-1.5 whitespace-pre-line text-sm text-muted-foreground">{item.body}</p>
          </li>
        ))}
      </ul>
    </section>
  );
}
