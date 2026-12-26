import {
  CalendarCheck,
  Crown,
  Dumbbell,
  Flag,
  Flame,
  Footprints,
  HeartPulse,
  Layers,
  Lock,
  Medal,
  Rocket,
  Star,
  Trophy,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { compact, shortDate } from "@/lib/format";
import { BADGE_GROUPS, type Badge, type BadgeIcon } from "@/lib/profiles";
import { cn } from "@/lib/utils";

const ICONS: Record<BadgeIcon, LucideIcon> = {
  flag: Flag,
  flame: Flame,
  calendar: CalendarCheck,
  crown: Crown,
  medal: Medal,
  zap: Zap,
  layers: Layers,
  trophy: Trophy,
  footprints: Footprints,
  heart: HeartPulse,
  dumbbell: Dumbbell,
  star: Star,
  rocket: Rocket,
};

export function BadgeGrid({ badges, narrow = false }: { badges: Badge[]; narrow?: boolean }) {
  return (
    <div className="space-y-6">
      {BADGE_GROUPS.map((group) => {
        const items = badges.filter((badge) => badge.group === group.key);
        if (items.length === 0) return null;
        const earned = items.filter((badge) => badge.earned).length;
        return (
          <section key={group.key} aria-label={group.label}>
            <h3 className="flex items-baseline justify-between gap-3 text-xs font-bold uppercase tracking-[0.18em] text-muted-foreground">
              <span>{group.label}</span>
              <span className="tabular-nums text-gold">{earned} / {items.length}</span>
            </h3>
            <BadgeList badges={items} narrow={narrow} />
          </section>
        );
      })}
    </div>
  );
}

function BadgeList({ badges, narrow }: { badges: Badge[]; narrow: boolean }) {
  return (
    <ul className={cn("mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3", !narrow && "lg:grid-cols-6")}>
      {badges.map((badge) => {
        const Icon = ICONS[badge.icon];
        const progress = Math.min(100, Math.round((badge.current / badge.target) * 100));
        return (
          <li
            key={badge.id}
            data-testid="badge"
            data-earned={badge.earned}
            className={cn(
              "flex flex-col items-center rounded-xl border p-3 text-center",
              badge.earned ? "border-gold/40 bg-gold/10" : "border-border bg-background/40",
            )}
          >
            <span
              className={cn(
                "relative flex size-12 items-center justify-center rounded-full",
                badge.earned ? "bg-gold-gradient text-gold-foreground shadow-gold" : "bg-muted text-muted-foreground",
              )}
              aria-hidden
            >
              <Icon className="size-6" />
              {badge.earned ? null : (
                <span className="absolute -bottom-1 -right-1 flex size-5 items-center justify-center rounded-full border border-border bg-card">
                  <Lock className="size-3" />
                </span>
              )}
            </span>
            <p className={cn("mt-2 font-display text-lg font-extrabold uppercase italic leading-tight", badge.earned ? "text-gold" : "text-foreground")}>
              {badge.name}
            </p>
            <p className="mt-1 text-xs leading-snug text-muted-foreground">{badge.description}</p>
            {badge.earned ? (
              <p className="mt-2 text-[0.65rem] font-bold uppercase tracking-wider text-gold">
                {badge.group === "champion" ? "Awarded" : "Earned"} {badge.earnedOn ? shortDate(badge.earnedOn) : ""}
              </p>
            ) : badge.note ? (
              <p className="mt-2 text-[0.65rem] font-semibold uppercase tracking-wider text-muted-foreground">{badge.note}</p>
            ) : (
              <div className="mt-2 w-full">
                <div className="h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
                  <div className="h-full rounded-full bg-primary-gradient" style={{ width: `${progress}%` }} />
                </div>
                <p className="mt-1 text-[0.65rem] font-semibold tabular-nums text-muted-foreground">
                  {compact(badge.current)} / {compact(badge.target)}
                </p>
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
