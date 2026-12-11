import { Suspense } from "react";
import type { Metadata } from "next";
import { DashboardScreen } from "@/features/rentals/dashboard/components/DashboardScreen";
import { DashboardSkeleton } from "@/features/rentals/dashboard/components/DashboardSkeleton";

export const metadata: Metadata = {
  title: "Dashboard",
};

const DashboardPage = () => {
  // DashboardScreen reads `?month=` via useSearchParams, which needs a Suspense boundary.
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardScreen />
    </Suspense>
  );
};

export default DashboardPage;
