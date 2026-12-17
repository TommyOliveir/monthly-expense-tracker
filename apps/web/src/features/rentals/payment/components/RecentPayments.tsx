"use client";

import { HandCoinsIcon } from "lucide-react";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { RetryAlert } from "@/shared/components/RetryAlert";
import { formatCurrency, formatManilaDate } from "@/shared/lib/format";
import { getErrorMessage } from "@/shared/lib/getErrorMessage";
import { BookingKindBadge } from "@/features/rentals/shared/components/BookingKindBadge";
import { RENT_CURRENCY } from "@/features/rentals/shared/constants/rentCurrency";
import { getBookerHref } from "@/features/rentals/shared/lib/personHref";
import { useRecentPayments } from "../hooks/useRecentPayments";
import { describeCharge, describePayment } from "../utils/paymentLabels";
import { UnitName } from "@/features/rentals/shared/components/UnitName";
import { PersonName } from "@/features/rentals/shared/components/PersonName";

const TITLE = "Recently received";

/** The latest payments from tenants and guests, newest first. */
export const RecentPayments = () => {
  const {
    recentPayments,
    isRecentPaymentsLoading,
    recentPaymentsError,
    refetchRecentPayments,
  } = useRecentPayments();

  const renderContent = () => {
    if (isRecentPaymentsLoading) {
      return <Skeleton className="h-24 rounded-xl" />;
    }
    if (recentPaymentsError && recentPayments.length === 0) {
      return (
        <RetryAlert
          variant="destructive"
          title="Couldn't load recent payments"
          description={getErrorMessage(recentPaymentsError)}
          onRetry={() => refetchRecentPayments()}
        />
      );
    }
    if (recentPayments.length === 0) {
      return (
        <p className="text-sm text-muted-foreground">
          No payments yet. They show up here once you record one.
        </p>
      );
    }
    return (
      <ul className="divide-y overflow-hidden rounded-xl border bg-card">
        {recentPayments.map((payment) => {
          const { kind, tenant, unit } = payment.charge.booking;
          return (
            <li
              key={payment.id}
              className="flex flex-wrap items-start gap-x-4 gap-y-1 px-4 py-3"
            >
              <div className="flex min-w-0 grow basis-full flex-col gap-0.5 sm:basis-0">
                <span className="flex flex-wrap items-center gap-2">
                  <PersonName
                    name={tenant.fullName}
                    href={getBookerHref(kind, tenant.id)}
                  />
                  <BookingKindBadge kind={kind} />
                </span>
                <span className="text-sm text-muted-foreground">
                  {describeCharge(payment.charge)} ·{" "}
                  <UnitName
                    label={unit.label}
                    propertyName={unit.property.name}
                  />
                </span>
              </div>
              <div className="flex flex-col sm:items-end">
                <span className="font-medium tabular-nums">
                  {formatCurrency(payment.amount, RENT_CURRENCY)}
                </span>
                <span className="text-sm text-muted-foreground">
                  {formatManilaDate(payment.paidOn)} ·{" "}
                  {describePayment(payment)}
                </span>
              </div>
            </li>
          );
        })}
      </ul>
    );
  };

  return (
    <section aria-label={TITLE} className="flex flex-col gap-3">
      <h2 className="flex items-center gap-2 font-display text-xl font-medium">
        <HandCoinsIcon aria-hidden className="size-5 text-success" />
        {TITLE}
      </h2>
      {/* A failed refresh must not hide the payments already on screen. */}
      {recentPaymentsError && recentPayments.length > 0 && (
        <RetryAlert
          variant="default"
          title="Couldn't refresh. Showing your saved data."
          description={getErrorMessage(recentPaymentsError)}
          onRetry={() => refetchRecentPayments()}
        />
      )}
      {renderContent()}
    </section>
  );
};
