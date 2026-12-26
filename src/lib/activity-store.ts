import { useSyncExternalStore } from "react";
import type { ActivityEntry } from "./leaderboards";
import { SAMPLE_ACTIVITIES } from "./placeholder-data";
import { applyDayEntry, type DayValues } from "./profiles";

// Temporary in-browser copy of the sample entries so edits show across pages.
// Nothing is stored: it resets on reload and is replaced by saved data once logging goes live.
let entries: ActivityEntry[] = SAMPLE_ACTIVITIES;
const listeners = new Set<() => void>();

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useActivities(): ActivityEntry[] {
  return useSyncExternalStore(subscribe, () => entries, () => SAMPLE_ACTIVITIES);
}

export function saveDayEntry(athleteId: string, date: string, values: DayValues) {
  entries = applyDayEntry(entries, athleteId, date, values);
  for (const listener of listeners) listener();
}
