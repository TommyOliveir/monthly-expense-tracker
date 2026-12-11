import type { QueryClient, QueryKey } from "@tanstack/react-query";

/**
 * Drops a deleted record's query from the cache without refetching it.
 * `removeQueries` alone would make a page still showing the record (the
 * detail page that deleted it, before it navigates away) build a new empty
 * query and fetch it, which 404s and flashes the loading or error state. So
 * while something still watches the query, it is removed once the last
 * watcher unmounts.
 */
export function removeQueryWhenUnwatched(
  queryClient: QueryClient,
  queryKey: QueryKey,
) {
  const queryCache = queryClient.getQueryCache();
  const query = queryCache.find({ queryKey, exact: true });
  if (!query) return;

  if (query.getObserversCount() === 0) {
    queryCache.remove(query);
    return;
  }

  // A refetch already running would only 404.
  void query.cancel();
  const unsubscribe = queryCache.subscribe((event) => {
    if (event.query !== query) return;
    // Removed some other way (e.g. the cache was cleared on sign-out).
    if (event.type === "removed") {
      unsubscribe();
      return;
    }
    if (event.type === "observerRemoved" && query.getObserversCount() === 0) {
      unsubscribe();
      queryCache.remove(query);
    }
  });
}
