import { useEffect, useState } from "react";
import { getCountdown, type Countdown as CountdownValue } from "@/lib/challenge";

const HEADLINES = {
  upcoming: "Challenge starts in",
  live: "Challenge ends in",
  finished: "Challenge complete",
} as const;

export function Countdown() {
  // Starts empty so the server and the browser render the same thing, then ticks in the browser.
  const [value, setValue] = useState<CountdownValue | null>(null);

  useEffect(() => {
    const tick = () => setValue(getCountdown(Date.now()));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, []);

  const cells = [
    { label: "Days", n: value?.days },
    { label: "Hours", n: value?.hours },
    { label: "Mins", n: value?.minutes },
    { label: "Secs", n: value?.seconds },
  ];

  return (
    <div className="border-t border-border pt-5">
      <p className="flex flex-wrap items-center gap-2 text-xs font-bold uppercase tracking-[0.22em] text-gold">
        <span className="size-2 shrink-0 rounded-full bg-gold" aria-hidden />
        <span data-testid="countdown-headline">{value ? HEADLINES[value.phase] : "Challenge countdown"}</span>
        {value?.day ? <span className="text-muted-foreground">· Day {value.day} of 31</span> : null}
      </p>
      <div className="mt-3 grid grid-cols-4 gap-2 sm:gap-3 md:gap-0" role="timer" aria-live="off">
        {cells.map((cell) => (
          <div key={cell.label} className="min-w-0 border-r border-border px-1 py-2 text-center last:border-r-0 md:px-2">
            <div className="font-display text-5xl font-extrabold tabular-nums leading-none sm:text-6xl md:text-[2.75rem]">
              {cell.n === undefined ? "--" : String(cell.n).padStart(2, "0")}
            </div>
            <div className="mt-1.5 text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-muted-foreground">
              {cell.label}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
