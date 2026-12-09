import { Suspense } from "react";
import type { Metadata } from "next";
import { MaintenanceScreen } from "@/features/maintenance/components/MaintenanceScreen";
import { MaintenanceSkeleton } from "@/features/maintenance/components/MaintenanceSkeleton";

export const metadata: Metadata = {
  title: "Maintenance · IPON Ledger",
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
