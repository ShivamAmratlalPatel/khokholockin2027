import { createServerFn } from "@tanstack/react-start";
import { loadPublicResults } from "./achievements.server";

// Public on purpose: daily figures of approved, active participants are what the leaderboards show.
export const listResultsFn = createServerFn({ method: "GET" }).handler(async () => loadPublicResults());
