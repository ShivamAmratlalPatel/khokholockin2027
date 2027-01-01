import { queryOptions } from "@tanstack/react-query";
import { listResultsFn } from "./results.functions";

/** Everyone's saved results and the current challenge day. Refreshes while a page stays open. */
export const resultsQuery = queryOptions({
  queryKey: ["results"],
  queryFn: () => listResultsFn(),
  refetchInterval: 60_000,
});
