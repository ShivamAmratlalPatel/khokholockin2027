import {
  CalendarCheck,
  Crown,
  Dumbbell,
  Flag,
  Flame,
  Footprints,
  HeartPulse,
  Lock,
  Medal,
  Rocket,
  Star,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { compact, shortDate } from "@/lib/format";
import type { Badge, BadgeIcon } from "@/lib/profiles";
import { cn } from "@/lib/utils";

const ICONS: Record<BadgeIcon, LucideIcon> = {
  flag: Flag,
  flame: Flame,
  calendar: CalendarCheck,
  crown: Crown,
  medal: Medal,
  zap: Zap,
  footprints: Footprints,
  heart: HeartPulse,
  dumbbell: Dumbbell,
  star: Star,
  rocket: Rocket,
};

export function BadgeGrid({ badges }: { badges: Badge[] }) {
  return (
    <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 sm:gap-3 lg:grid-cols-6">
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
                Earned {badge.earnedOn ? shortDate(badge.earnedOn) : ""}
              </p>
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
