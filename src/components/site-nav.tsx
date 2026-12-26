import { Link } from "@tanstack/react-router";
import { Home, PlusCircle, Trophy, Users } from "lucide-react";
import { ClubLogos } from "@/components/club-logos";

const NAV = [
  { to: "/", label: "Home", short: "Home", icon: Home, exact: true },
  { to: "/leaderboards", label: "Leaderboards", short: "Ranks", icon: Trophy, exact: false },
  { to: "/log", label: "Log activity", short: "Log", icon: PlusCircle, exact: false },
  { to: "/athletes", label: "Athletes", short: "Athletes", icon: Users, exact: false },
] as const;

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/85 backdrop-blur-lg">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-3 px-4 lg:px-6">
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

        <nav aria-label="Main" className="ml-auto hidden items-center gap-1 md:flex">
          {NAV.filter((item) => item.to !== "/log").map((item) => (
            <Link
              key={item.to}
              to={item.to}
              activeOptions={{ exact: item.exact }}
              className="rounded-full px-4 py-2 text-sm font-semibold text-muted-foreground transition-colors hover:text-foreground"
              activeProps={{ className: "bg-accent text-foreground" }}
            >
              {item.label}
            </Link>
          ))}
          <Link
            to="/log"
            className="ml-2 inline-flex items-center gap-2 rounded-full bg-gold-gradient px-5 py-2 text-sm font-bold text-gold-foreground shadow-gold transition-transform hover:-translate-y-0.5"
          >
            <PlusCircle className="size-4" aria-hidden />
            Log activity
          </Link>
        </nav>
      </div>
    </header>
  );
}

export function MobileTabBar() {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card/95 pb-[env(safe-area-inset-bottom)] backdrop-blur-lg md:hidden"
    >
      <ul className="mx-auto grid max-w-md grid-cols-4">
        {NAV.map((item) => (
          <li key={item.to}>
            <Link
              to={item.to}
              activeOptions={{ exact: item.exact }}
              className="flex h-16 flex-col items-center justify-center gap-1 text-[0.7rem] font-semibold uppercase tracking-wider text-muted-foreground"
              activeProps={{ className: "text-gold" }}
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
