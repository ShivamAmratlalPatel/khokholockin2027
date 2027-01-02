import { useEffect, useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { Download, Images, RefreshCw } from "lucide-react";
import { adminStoryFn } from "@/lib/admin.functions";
import { deliverFile } from "@/lib/download";
import { dayLabel } from "@/lib/format";
import { MAX_DATE, MIN_DATE } from "@/lib/leaderboards";
import type { StoryFiles, StoryTheme, StoryThemes } from "@/lib/story-image";
import { cn } from "@/lib/utils";
import { card, goldButton, heading, inputClass, smallButton } from "./shared";

type Prepared = { files: StoryFiles; summaryUrl: string; leaderboardUrl: string };

function revoke(files: Prepared | null) {
  if (!files) return;
  URL.revokeObjectURL(files.summaryUrl);
  URL.revokeObjectURL(files.leaderboardUrl);
}

export function StoryTab({ date, onDate }: { date: string; onDate: (date: string) => void }) {
  const loadStory = useServerFn(adminStoryFn);
  const [themes, setThemes] = useState<StoryThemes>({ summary: "manchester", leaderboard: "manchester" });
  const [prepared, setPrepared] = useState<Prepared | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => () => revoke(prepared), [prepared]);

  // Generate first. The later download tap can then hand the PNG straight to the phone's share sheet.
  const prepare = useMutation({
    mutationFn: async () => {
      const result = await loadStory({ data: { date } });
      if (!result.ok) throw new Error(result.error);
      const { renderStoryImages } = await import("@/lib/story-image");
      const files = await renderStoryImages(result.story, themes);
      return {
        files,
        summaryUrl: URL.createObjectURL(files.summary),
        leaderboardUrl: URL.createObjectURL(files.leaderboard),
      };
    },
    onSuccess: (next) => {
      setPrepared(next);
      setError(null);
    },
    onError: (cause) => {
      setPrepared(null);
      setError(cause instanceof Error ? cause.message : "The story images could not be prepared.");
    },
  });

  const changeDate = (next: string) => {
    setPrepared(null);
    setError(null);
    onDate(next);
  };

  return (
    <div className="space-y-4">
      <section aria-labelledby="story-heading" className={card}>
        <h2 id="story-heading" className={cn(heading, "flex items-center gap-2")}>
          <Images className="size-7 shrink-0 text-gold" aria-hidden />
          Instagram stories
        </h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Two portrait PNG images: the day's totals and winners, then the overall leaderboard using
          every result saved up to that day.
        </p>
        <p className="mt-2 text-sm text-muted-foreground">Choose colours for each image before creating it. These choices do not change the website colours.</p>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          {(["summary", "leaderboard"] as const).map((image) => (
            <StoryColourSelector
              key={image}
              title={image === "summary" ? "Daily summary colours" : "Live leaderboard colours"}
              value={themes[image]}
              disabled={prepare.isPending}
              onChange={(theme) => {
                setThemes((current) => ({ ...current, [image]: theme }));
                setPrepared(null);
                setError(null);
              }}
            />
          ))}
        </div>
        <div className="mt-5 grid gap-3 sm:grid-cols-[minmax(0,1fr)_auto] sm:items-end">
          <label className="block text-sm font-bold">
            Story date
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
              ? "Creating images…"
              : prepared
                ? "Refresh images"
                : "Create story images"}
          </button>
        </div>
        {error ? (
          <p role="alert" className="mt-3 text-sm font-semibold text-destructive">
            {error}
          </p>
        ) : null}
        {prepared ? (
          <p role="status" className="mt-4 text-sm font-semibold text-success">
            Ready for {dayLabel(date)}. Download each image, or use your phone's share sheet to save
            them.
          </p>
        ) : null}
      </section>

      {prepared ? (
        <div className="grid gap-4 sm:grid-cols-2">
          <StoryPreview
            title="1. Daily summary"
            src={prepared.summaryUrl}
            alt={`Daily summary for ${dayLabel(date)}: results, activity totals and category leaders`}
            onDownload={() =>
              void deliverFile(prepared.files.summary, `kho-kho-${date}-daily-summary.png`)
            }
          />
          <StoryPreview
            title="2. Live leaderboard"
            src={prepared.leaderboardUrl}
            alt={`Overall live leaderboard through ${dayLabel(date)}`}
            onDownload={() =>
              void deliverFile(prepared.files.leaderboard, `kho-kho-${date}-live-leaderboard.png`)
            }
          />
        </div>
      ) : null}
    </div>
  );
}

function StoryPreview({
  title,
  src,
  alt,
  onDownload,
}: {
  title: string;
  src: string;
  alt: string;
  onDownload: () => void;
}) {
  return (
    <section className={cn(card, "min-w-0")}>
      <h3 className="font-display text-2xl font-extrabold uppercase">{title}</h3>
      <img
        src={src}
        alt={alt}
        width={1080}
        height={1920}
        loading="lazy"
        className="mt-3 aspect-[9/16] w-full rounded-sm border border-border object-contain"
      />
      <button type="button" className={cn(smallButton, "mt-4 w-full")} onClick={onDownload}>
        <Download className="size-4" aria-hidden />
        Download PNG
      </button>
    </section>
  );
}

function StoryColourSelector({ title, value, disabled, onChange }: {
  title: string;
  value: StoryTheme;
  disabled: boolean;
  onChange: (value: StoryTheme) => void;
}) {
  return (
    <fieldset disabled={disabled}>
      <legend className="text-sm font-bold">{title}</legend>
      <div className="mt-2 grid grid-cols-2 gap-2">
        {(["manchester", "leicestershire"] as const).map((theme) => (
          <button
            key={theme}
            type="button"
            aria-pressed={value === theme}
            className={cn(smallButton, "min-w-0 px-2", value === theme && "border-gold bg-gold/10 text-gold")}
            onClick={() => onChange(theme)}
          >
            {theme === "manchester" ? "Manchester" : "Leicestershire"}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
