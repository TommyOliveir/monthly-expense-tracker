import { Skeleton } from "@/shared/components/ui/skeleton";

export const MaintenanceSkeleton = () => {
  return (
    <main
      role="status"
      className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 pt-6 pb-12 sm:px-6 sm:pt-8 lg:px-8"
    >
      <span className="sr-only">Loading maintenance…</span>
      <Skeleton className="h-10 w-64" />
      <div className="grid gap-4 lg:grid-cols-3">
        <Skeleton className="h-48 rounded-2xl" />
        <Skeleton className="h-48 rounded-2xl" />
        <Skeleton className="h-48 rounded-2xl" />
      </div>
      <Skeleton className="h-32 rounded-xl" />
    </main>
  );
};
