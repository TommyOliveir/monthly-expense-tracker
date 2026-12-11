import { Skeleton } from "@/shared/components/ui/skeleton";

export const UtilitiesSkeleton = () => {
  return (
    <main
      role="status"
      className="mx-auto flex w-full max-w-5xl flex-1 flex-col gap-6 px-4 pt-6 pb-12 sm:px-6 sm:pt-8 lg:px-8"
    >
      <span className="sr-only">Loading utilities…</span>
      <Skeleton className="h-10 w-64" />
      <div className="grid gap-3 sm:grid-cols-3">
        <Skeleton className="h-24 rounded-xl" />
        <Skeleton className="h-24 rounded-xl" />
        <Skeleton className="h-24 rounded-xl" />
      </div>
      <Skeleton className="h-48 rounded-xl" />
    </main>
  );
};
