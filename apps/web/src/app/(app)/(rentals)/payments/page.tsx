import { Suspense } from "react";
import type { Metadata } from "next";
import { PaymentsScreen } from "@/features/rentals/payment/components/PaymentsScreen";
import { PaymentsSkeleton } from "@/features/rentals/payment/components/PaymentsSkeleton";

export const metadata: Metadata = {
  title: "Payments",
};

const PaymentsPage = () => {
  // PaymentsScreen reads `?month=` via useSearchParams, which needs a Suspense boundary.
  return (
    <Suspense fallback={<PaymentsSkeleton />}>
      <PaymentsScreen />
    </Suspense>
  );
};

export default PaymentsPage;
