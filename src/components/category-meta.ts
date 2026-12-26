import { Dumbbell, Footprints, HeartPulse, type LucideIcon } from "lucide-react";
import type { CategoryKey } from "@/lib/placeholder-data";

export const CATEGORY_META: Record<
  CategoryKey,
  { label: string; field: string; unit: string; icon: LucideIcon; text: string; tint: string; dot: string; color: string }
> = {
  steps: { label: "Steps", field: "Steps", unit: "steps", icon: Footprints, text: "text-steps", tint: "bg-steps/15", dot: "bg-steps", color: "var(--steps)" },
  cardio: { label: "Cardio", field: "Cardio minutes", unit: "min", icon: HeartPulse, text: "text-cardio", tint: "bg-cardio/15", dot: "bg-cardio", color: "var(--cardio)" },
  lifts: { label: "Weightlifting", field: "Weightlifting reps", unit: "reps", icon: Dumbbell, text: "text-lifts", tint: "bg-lifts/15", dot: "bg-lifts", color: "var(--lifts)" },
};
