import { Link } from "@tanstack/react-router";
import type { LucideIcon } from "lucide-react";
import { ArrowLeft } from "lucide-react";

export function ComingSoon({ icon: Icon, title, text }: { icon: LucideIcon; title: string; text: string }) {
  return (
    <main className="mx-auto flex max-w-xl flex-col items-center px-4 py-20 text-center lg:py-28">
      <span className="flex size-16 items-center justify-center rounded-2xl bg-primary-gradient text-primary-foreground shadow-glow">
        <Icon className="size-8" aria-hidden />
      </span>
      <h1 className="mt-6 font-display text-5xl font-extrabold uppercase italic leading-none">{title}</h1>
      <p className="mt-4 text-muted-foreground">{text}</p>
      <span className="mt-6 rounded-full border border-gold/40 bg-gold/10 px-4 py-1.5 text-xs font-bold uppercase tracking-[0.2em] text-gold">
        Coming in the next stage
      </span>
      <Link
        to="/"
        className="mt-8 inline-flex items-center gap-2 rounded-full border border-border px-5 py-2.5 text-sm font-semibold transition-colors hover:bg-accent"
      >
        <ArrowLeft className="size-4" aria-hidden />
        Back to the dashboard
      </Link>
    </main>
  );
}
