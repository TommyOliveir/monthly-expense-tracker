import { Suspense } from "react";
import type { Metadata } from "next";
import { UtilitiesScreen } from "@/features/rentals/utility/components/UtilitiesScreen";
import { UtilitiesSkeleton } from "@/features/rentals/utility/components/UtilitiesSkeleton";

export const metadata: Metadata = {
  title: "Utilities",
};

const UtilitiesPage = () => {
  // UtilitiesScreen reads `?month=` via useSearchParams, which needs a Suspense boundary.
  return (
    <Suspense fallback={<UtilitiesSkeleton />}>
      <UtilitiesScreen />
    </Suspense>
  );
};

export default UtilitiesPage;
