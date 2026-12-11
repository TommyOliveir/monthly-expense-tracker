import { Suspense } from "react";
import type { Metadata } from "next";
import { MaintenanceScreen } from "@/features/rentals/maintenance/components/MaintenanceScreen";
import { MaintenanceSkeleton } from "@/features/rentals/maintenance/components/MaintenanceSkeleton";

export const metadata: Metadata = {
  title: "Maintenance",
};

const MaintenancePage = () => {
  // MaintenanceScreen reads `?unit=` via useSearchParams, which needs a Suspense boundary.
  return (
    <Suspense fallback={<MaintenanceSkeleton />}>
      <MaintenanceScreen />
    </Suspense>
  );
};

export default MaintenancePage;
