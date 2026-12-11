import { QueryClient, QueryObserver } from "@tanstack/react-query";
import { describe, expect, it, vi } from "vitest";
import { removeQueryWhenUnwatched } from "./removeQueryWhenUnwatched";

const KEY = ["properties", "detail", "property-1"];

function setUp() {
  const queryClient = new QueryClient();
  const queryFn = vi.fn().mockResolvedValue({ name: "Lafayette" });
  queryClient.setQueryData(KEY, { name: "Lafayette" });
  return { queryClient, queryFn };
}

describe("removeQueryWhenUnwatched", () => {
  it("should remove a query nothing watches right away", () => {
    const { queryClient } = setUp();

    removeQueryWhenUnwatched(queryClient, KEY);

    expect(queryClient.getQueryCache().find({ queryKey: KEY })).toBeUndefined();
  });

  it("should keep a watched query, without refetching, until its last watcher leaves", () => {
    const { queryClient, queryFn } = setUp();
    const observer = new QueryObserver(queryClient, {
      queryKey: KEY,
      queryFn,
      staleTime: Infinity,
    });
    const unsubscribe = observer.subscribe(() => {});

    removeQueryWhenUnwatched(queryClient, KEY);

    expect(queryClient.getQueryData(KEY)).toEqual({ name: "Lafayette" });
    unsubscribe();
    expect(queryClient.getQueryCache().find({ queryKey: KEY })).toBeUndefined();
    expect(queryFn).not.toHaveBeenCalled();
  });

  it("should do nothing when the query isn't cached", () => {
    const queryClient = new QueryClient();

    expect(() =>
      removeQueryWhenUnwatched(queryClient, ["missing"]),
    ).not.toThrow();
  });
});
