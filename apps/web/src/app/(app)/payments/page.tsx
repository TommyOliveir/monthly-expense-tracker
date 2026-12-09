import { Suspense } from "react";
import type { Metadata } from "next";
import { PaymentsScreen } from "@/features/payment/components/PaymentsScreen";
import { PaymentsSkeleton } from "@/features/payment/components/PaymentsSkeleton";

export const metadata: Metadata = {
  title: "Payments · IPON Ledger",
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
