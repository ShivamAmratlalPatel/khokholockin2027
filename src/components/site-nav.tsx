import { Link } from "@tanstack/react-router";
import { useEffect, useState } from "react";
import { Home, PlusCircle, Trophy, Users } from "lucide-react";
import { ClubLogos } from "@/components/club-logos";

const NAV = [
  { to: "/", label: "Home", short: "Home", icon: Home, exact: true },
  { to: "/leaderboards", label: "Leaderboards", short: "Ranks", icon: Trophy, exact: false },
  { to: "/log", label: "Log activity", short: "Log", icon: PlusCircle, exact: false },
  { to: "/athletes", label: "Athletes", short: "Athletes", icon: Users, exact: false },
] as const;

export function SiteHeader() {
  const [clubTheme, setClubTheme] = useState<"manchester" | "leicestershire">("manchester");

  useEffect(() => {
    document.documentElement.dataset["clubTheme"] = clubTheme;
  }, [clubTheme]);

  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background">
      <div className="mx-auto flex h-20 max-w-6xl items-center gap-3 px-4 lg:px-6">
        <Link to="/" className="flex min-w-0 items-center gap-3">
          <ClubLogos />
          <span className="min-w-0 font-display leading-none">
            <span className="block truncate text-xl font-extrabold uppercase italic tracking-wide">
              Kho Kho <span className="text-gold-gradient">Lock In</span>
            </span>
            <span className="block text-[0.7rem] font-semibold uppercase tracking-[0.28em] text-muted-foreground">
              January 2027
            </span>
          </span>
        </Link>

        <nav aria-label="Main" className="ml-auto hidden items-center gap-1 lg:flex">
          {NAV.filter((item) => item.to !== "/log").map((item) => (
            <Link
              key={item.to}
              to={item.to}
              activeOptions={{ exact: item.exact }}
              className="border-b-2 border-transparent px-4 py-3 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground"
              activeProps={{ className: "border-gold text-foreground" }}
            >
              {item.label}
            </Link>
          ))}
          <Link
            to="/log"
            className="ml-2 inline-flex items-center gap-2 rounded-sm bg-gold-gradient px-5 py-2 text-sm font-bold text-gold-foreground transition-colors hover:bg-gold/90"
          >
            <PlusCircle className="size-4" aria-hidden />
            Log activity
          </Link>
        </nav>
        <div role="group" aria-label="Club colour scheme" className="ml-auto flex shrink-0 border border-border lg:ml-2">
          {([
            { value: "manchester", label: "Manchester", short: "MCR" },
            { value: "leicestershire", label: "Leicestershire", short: "LEI" },
          ] as const).map((club) => (
            <button
              key={club.value}
              type="button"
              aria-label={`${club.label} colours`}
              aria-pressed={clubTheme === club.value}
              title={`${club.label} colours`}
              onClick={() => setClubTheme(club.value)}
              className={`min-h-11 min-w-11 border-b-2 px-2 text-xs font-bold tracking-wider transition-colors ${clubTheme === club.value ? "border-club-secondary bg-gold text-gold-foreground" : "border-transparent text-muted-foreground hover:bg-accent hover:text-foreground"}`}
            >
              {club.short}
            </button>
          ))}
        </div>
      </div>
    </header>
  );
}

export function MobileTabBar() {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-background pb-[env(safe-area-inset-bottom)] lg:hidden"
    >
      <ul className="mx-auto grid max-w-md grid-cols-4">
        {NAV.map((item) => (
          <li key={item.to}>
            <Link
              to={item.to}
              activeOptions={{ exact: item.exact }}
              className="flex h-16 flex-col items-center justify-center gap-1 text-[0.7rem] font-semibold uppercase tracking-wider text-muted-foreground"
              activeProps={{ className: "border-t-2 border-gold bg-card text-gold" }}
            >
              <item.icon className="size-5" aria-hidden />
              {item.short}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-6xl flex-col items-center gap-3 px-4 py-8 text-center sm:flex-row sm:text-left lg:px-6">
        <ClubLogos size="md" />
        <p className="text-sm text-muted-foreground">
          A joint challenge by Manchester Kho Kho Club and Leicestershire Kho Kho Club.
          <span className="block">1 – 31 January 2027</span>
        </p>
        <Link to="/admin" className="text-xs font-semibold text-muted-foreground underline-offset-4 hover:text-foreground hover:underline sm:ml-auto">
          Organiser sign-in
        </Link>
      </div>
    </footer>
  );
}
