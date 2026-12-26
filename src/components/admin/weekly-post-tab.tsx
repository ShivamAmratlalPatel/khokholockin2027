import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Download, RefreshCw, SquareStack } from "lucide-react";
import { adminWeeklyPostFn } from "@/lib/admin.functions";
import { deliverFile } from "@/lib/download";
import { MAX_DATE, MIN_DATE } from "@/lib/leaderboards";
import type { WeeklyPostData } from "@/lib/weekly";
import { cn } from "@/lib/utils";
import { card, goldButton, heading, inputClass, smallButton } from "./shared";

type Prepared = { data: WeeklyPostData; file: Blob; url: string };

export function WeeklyPostTab({ date, onDate }: { date: string; onDate: (date: string) => void }) {
  const loadWeekly = useServerFn(adminWeeklyPostFn);
  const [prepared, setPrepared] = useState<Prepared | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(
    () => () => {
      if (prepared) URL.revokeObjectURL(prepared.url);
    },
    [prepared],
  );

  const prepare = useMutation({
    mutationFn: async () => {
      const result = await loadWeekly({ data: { date } });
      if (!result.ok) throw new Error(result.error);
      const { renderWeeklyPost } = await import("@/lib/weekly-image");
      const file = await renderWeeklyPost(result.weekly);
      return { data: result.weekly, file, url: URL.createObjectURL(file) };
    },
    onSuccess: (next) => {
      setPrepared(next);
      setError(null);
    },
    onError: (cause) => {
      setPrepared(null);
      setError(cause instanceof Error ? cause.message : "The weekly post could not be prepared.");
    },
  });

  const changeDate = (next: string) => {
    setPrepared(null);
    setError(null);
    onDate(next);
  };

  return (
    <div className="space-y-4">
      <section aria-labelledby="weekly-heading" className={card}>
        <h2 id="weekly-heading" className={cn(heading, "flex items-center gap-2")}>
          <SquareStack className="size-7 shrink-0 text-gold" aria-hidden />
          Weekly Instagram post
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          One portrait PNG with the week's activity totals, category leaders and top three overall.
          Pick any day in the week; only January challenge days are counted.
        </p>
        <div className="mt-5 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
          <label className="block text-sm font-bold">
            Any day in the week
            <input
              type="date"
              min={MIN_DATE}
              max={MAX_DATE}
              value={date}
              disabled={prepare.isPending}
              onChange={(event) => changeDate(event.target.value)}
              className={cn(inputClass, "mt-2")}
            />
          </label>
          <button
            type="button"
            className={cn(goldButton, "w-full sm:w-auto")}
            disabled={prepare.isPending}
            onClick={() => prepare.mutate()}
          >
            <RefreshCw className={cn("size-4", prepare.isPending && "animate-spin")} aria-hidden />
            {prepare.isPending
              ? "Creating post…"
              : prepared
                ? "Refresh post"
                : "Create weekly post"}
          </button>
        </div>
        {prepared ? (
          <p className="mt-3 text-sm font-semibold text-primary-glow">{prepared.data.rangeLabel}</p>
        ) : null}
        {error ? (
          <p role="alert" className="mt-3 text-sm font-semibold text-destructive">
            {error}
          </p>
        ) : null}
        {prepared ? (
          <p role="status" className="mt-4 text-sm font-semibold text-success">
            Ready for {prepared.data.rangeLabel}. Download it, or use your phone's share sheet to
            save it.
          </p>
        ) : null}
      </section>

      {prepared ? (
        <section className={cn(card, "min-w-0")} aria-label="Weekly post preview">
          <h3 className="font-display text-2xl font-extrabold uppercase italic">
            Instagram post preview
          </h3>
          <img
            src={prepared.url}
            alt={`Weekly summary for ${prepared.data.rangeLabel}: activity totals, category leaders and overall top three`}
            width={1080}
            height={1350}
            loading="lazy"
            className="mx-auto mt-3 aspect-[4/5] w-full max-w-lg rounded-xl border border-border object-contain"
          />
          <button
            type="button"
            className={cn(smallButton, "mt-4 w-full")}
            onClick={() =>
              void deliverFile(
                prepared.file,
                `kho-kho-${prepared.data.start}-to-${prepared.data.end}-weekly-summary.png`,
              )
            }
          >
            <Download className="size-4" aria-hidden />
            Download PNG
          </button>
        </section>
      ) : null}
    </div>
  );
}
