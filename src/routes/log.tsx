import { createFileRoute, Link } from "@tanstack/react-router";
import { ArrowRight } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { EntryForm } from "@/components/log/entry-form";
import { ChangePasscodePanel, SignInPanel } from "@/components/log/sign-in-panel";
import { GoogleAuthBridge } from "@/components/log/google-auth";
import { getMeFn } from "@/lib/activity-log.functions";

const TITLE = "Log activity — KHO KHO LOCK IN 2027";
const DESCRIPTION = "Record your steps, cardio minutes and weightlifting reps for today or yesterday, by the end of the following day.";

export const Route = createFileRoute("/log")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESCRIPTION },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: DESCRIPTION },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary" },
    ],
  }),
  component: LogPage,
});

function LogPage() {
  const loadMe = useServerFn(getMeFn);
  const me = useQuery({ queryKey: ["log", "me"], queryFn: () => loadMe() });

  return (
    <main className="mx-auto max-w-2xl px-4 py-5 sm:py-8">
      <header>
        <p className="text-xs font-bold uppercase tracking-[0.24em] text-primary-glow">Your daily numbers</p>
        <h1 className="mt-1 font-display text-5xl font-extrabold uppercase leading-none sm:text-6xl">
          Log activity<span className="text-gold">.</span>
        </h1>
        <p className="mt-3 text-sm text-muted-foreground">
          Log today or yesterday only. Activity must be saved by the end of the following day to count; saving again updates that day's entry.
        </p>
        <Link
          to="/"
          hash="rules"
          className="mt-4 inline-flex min-h-10 items-center gap-2 border-l-2 border-gold pl-3 text-xs font-bold uppercase tracking-wider text-gold hover:text-foreground"
        >
          Read the activity rules <ArrowRight className="size-4" aria-hidden />
        </Link>
      </header>

      <GoogleAuthBridge />

      <div className="mt-6">
        {me.isPending ? (
          <p className="rounded-sm border border-border bg-card p-5 text-sm text-muted-foreground">Loading…</p>
        ) : me.isError ? (
          <div className="rounded-sm border border-border bg-card p-5 text-sm">
            <p className="text-destructive">This page didn't load.</p>
            <button type="button" onClick={() => me.refetch()} className="mt-2 font-bold text-primary-glow underline">
              Try again
            </button>
          </div>
        ) : !me.data ? (
          <SignInPanel />
        ) : me.data.mustChange ? (
          <ChangePasscodePanel name={me.data.participant.name} />
        ) : (
          <EntryForm participant={me.data.participant} googleLinked={me.data.googleLinked} />
        )}
      </div>
    </main>
  );
}
