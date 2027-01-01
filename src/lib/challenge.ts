// Challenge window. January in the UK is GMT, so UTC midnights are local midnights.
export const CHALLENGE_NAME = "KHO KHO LOCK IN 2027";
export const CHALLENGE_START = Date.UTC(2027, 0, 1, 0, 0, 0);
export const CHALLENGE_END = Date.UTC(2027, 1, 1, 0, 0, 0);
export const CHALLENGE_DAYS = 31;
export const POINTS_SCALE = [25, 18, 15, 12, 10, 8, 6, 4, 2, 1] as const;
/** Steps and cardio are worth double weightlifting. Applied to every daily score. */
export const POINTS_MULTIPLIER = { steps: 2, cardio: 2, lifts: 1 } as const;

/** Points for a daily finishing place (1 = first) in one category. */
export function pointsFor(category: keyof typeof POINTS_MULTIPLIER, rank: number): number {
  return (POINTS_SCALE[rank - 1] ?? 0) * POINTS_MULTIPLIER[category];
}

export type ChallengePhase = "upcoming" | "live" | "finished";

export type Countdown = {
  phase: ChallengePhase;
  /** Day of the challenge, 1-31, while live; otherwise null. */
  day: number | null;
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
};

export function getCountdown(now: number): Countdown {
  const phase: ChallengePhase =
    now < CHALLENGE_START ? "upcoming" : now < CHALLENGE_END ? "live" : "finished";
  const target = phase === "upcoming" ? CHALLENGE_START : CHALLENGE_END;
  const remaining = phase === "finished" ? 0 : Math.max(0, Math.floor((target - now) / 1000));
  return {
    phase,
    day: phase === "live" ? Math.floor((now - CHALLENGE_START) / 86_400_000) + 1 : null,
    days: Math.floor(remaining / 86_400),
    hours: Math.floor((remaining % 86_400) / 3600),
    minutes: Math.floor((remaining % 3600) / 60),
    seconds: remaining % 60,
  };
}

/** Highest value accepted for one day, per category. Stops typos and impossible entries. */
export const ENTRY_LIMITS = { steps: 100_000, cardio: 720, lifts: 5_000 } as const;
