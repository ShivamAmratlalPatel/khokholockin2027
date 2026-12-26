import type { Club } from "./placeholder-data";

export const CLUB_NAME: Record<Club, string> = { MCR: "Manchester", LEI: "Leicestershire" };

const numberFormat = new Intl.NumberFormat("en-GB");
export const fmt = (value: number) => numberFormat.format(value);

/** Hand-rolled so the server and the browser always print the same text. */
export const compact = (value: number) => {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(1).replace(/\.0$/, "")}m`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1).replace(/\.0$/, "")}k`;
  return fmt(value);
};

export const initials = (name: string) =>
  name.split(" ").map((part) => part.charAt(0)).join("").slice(0, 2);

const WEEKDAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"] as const;
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"] as const;

const parts = (dateKey: string) => new Date(`${dateKey}T12:00:00Z`);

/** "12 Jan" for a London calendar date key. */
export const shortDate = (dateKey: string) => {
  const date = parts(dateKey);
  return `${date.getUTCDate()} ${MONTHS[date.getUTCMonth()] ?? ""}`;
};

/** "Tue 12 Jan" for a London calendar date key. */
export const dayLabel = (dateKey: string) =>
  `${WEEKDAYS[parts(dateKey).getUTCDay()] ?? ""} ${shortDate(dateKey)}`;
