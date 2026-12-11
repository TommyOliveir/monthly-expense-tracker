import { Suspense } from "react";
import type { Metadata } from "next";
import { TrackerScreen } from "@/features/budget-tracker/tracker/components/TrackerScreen";
import { TrackerSkeleton } from "@/features/budget-tracker/tracker/components/TrackerSkeleton";

export const metadata: Metadata = {
  title: "Tracker",
};

const TrackerPage = () => {
  // TrackerScreen reads `?month=` via useSearchParams, which needs a Suspense boundary.
  return (
    <Suspense fallback={<TrackerSkeleton />}>
      <TrackerScreen />
    </Suspense>
  );
};

export default TrackerPage;
