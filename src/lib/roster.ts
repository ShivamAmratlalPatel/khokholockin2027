import { queryOptions } from "@tanstack/react-query";
import { listParticipantsFn } from "./activity-log.functions";

/** Approved, active participants shown on public pages. */
export const rosterQuery = queryOptions({
  queryKey: ["participants", "public-roster"],
  queryFn: () => listParticipantsFn(),
});
