"use client";

import { useAuth } from "@/features/core/auth/AuthProvider";
import { useCurrency } from "@/features/budget-tracker/currency/hooks/useCurrency";
import { TrackerDashboard } from "./TrackerDashboard";

// AppAuthGate in the (app) layout only renders this once the user is signed in.
export const TrackerScreen = () => {
  const { user } = useAuth();
  const { currency, setCurrency } = useCurrency();

  const firstName = user?.name?.trim().split(/\s+/)[0] || undefined;

  return (
    <TrackerDashboard
      firstName={firstName}
      currency={currency}
      onCurrencyChange={setCurrency}
    />
  );
};
