import Link from "next/link";
import {
  HandCoinsIcon,
  PencilIcon,
  ReceiptIcon,
  Trash2Icon,
} from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import { RENT_CURRENCY } from "@/shared/constants/rentCurrency";
import { formatCurrency, formatManilaDate } from "@/shared/lib/format";
import type { ICharge, IPayment } from "../types/payment";
import { describeCharge, describePayment } from "../utils/paymentLabels";
import { ChargeStatusBadge } from "./ChargeStatusBadge";

interface IChargeListProps {
  charges: ICharge[];
  // The payments page lists every tenant; a tenant's page doesn't need it.
  showBooking: boolean;
  onRecordPayment: (charge: ICharge) => void;
  onEditCharge: (charge: ICharge) => void;
  onDeleteCharge: (charge: ICharge) => void;
  onViewReceipts: (payment: IPayment) => void;
  onDeletePayment: (payment: IPayment) => void;
}

function money(amount: number) {
  return formatCurrency(amount, RENT_CURRENCY);
}

function describeProgress(charge: ICharge) {
  const due = `Due ${formatManilaDate(charge.dueDate)}`;
  if (charge.status === "PAID" || charge.amountPaid === 0) return due;
  return `${due} · ${money(charge.amountPaid)} paid, ${money(charge.balance)} left`;
}

export const ChargeList = ({
  charges,
  showBooking,
  onRecordPayment,
  onEditCharge,
  onDeleteCharge,
  onViewReceipts,
  onDeletePayment,
}: IChargeListProps) => {
  return (
    <ul className="divide-y rounded-xl border bg-card">
      {charges.map((charge) => {
        const label = describeCharge(charge);
        const { tenant, unit } = charge.booking;
        return (
          <li key={charge.id} className="flex flex-col gap-2 px-4 py-3">
            <div className="flex flex-wrap items-start gap-x-4 gap-y-2">
              <div className="flex min-w-0 flex-1 flex-col gap-0.5">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-medium">{label}</span>
                  <ChargeStatusBadge status={charge.status} />
                </div>
                {showBooking && (
                  <span className="text-sm text-muted-foreground">
                    <Link
                      href={`/tenants/${tenant.id}`}
                      className="font-medium text-foreground underline-offset-4 hover:underline"
                    >
                      {tenant.fullName}
                    </Link>{" "}
                    · Unit {unit.label} · {unit.property.name}
                  </span>
                )}
                <span className="text-sm text-muted-foreground">
                  {describeProgress(charge)}
                </span>
              </div>
              <span className="font-medium tabular-nums">
                {money(charge.amountDue)}
              </span>
              <div className="flex gap-1">
                {charge.balance > 0 && (
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-8"
                    onClick={() => onRecordPayment(charge)}
                  >
                    <HandCoinsIcon aria-hidden />
                    Record payment
                  </Button>
                )}
                {charge.kind === "OTHER" && (
                  <>
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      aria-label={`Edit ${label}`}
                      onClick={() => onEditCharge(charge)}
                    >
                      <PencilIcon aria-hidden />
                    </Button>
                    <Button
                      size="icon-sm"
                      variant="ghost"
                      aria-label={`Delete ${label}`}
                      onClick={() => onDeleteCharge(charge)}
                    >
                      <Trash2Icon aria-hidden />
                    </Button>
                  </>
                )}
              </div>
            </div>

            {charge.payments.length > 0 && (
              <ul
                aria-label={`Payments for ${label}`}
                className="flex flex-col gap-1 border-l-2 border-brand/30 pl-3 text-sm"
              >
                {charge.payments.map((payment) => {
                  const paidLabel = `${money(payment.amount)} paid ${formatManilaDate(payment.paidOn)}`;
                  return (
                    <li
                      key={payment.id}
                      className="flex flex-wrap items-center gap-x-3 gap-y-1"
                    >
                      <span className="font-medium tabular-nums">
                        {money(payment.amount)}
                      </span>
                      <span className="text-muted-foreground">
                        {formatManilaDate(payment.paidOn)} ·{" "}
                        {describePayment(payment)}
                      </span>
                      <span className="flex gap-1">
                        <Button
                          size="xs"
                          variant="ghost"
                          aria-label={`Receipts for ${paidLabel}`}
                          onClick={() => onViewReceipts(payment)}
                        >
                          <ReceiptIcon aria-hidden />
                          Receipts
                        </Button>
                        <Button
                          size="icon-xs"
                          variant="ghost"
                          aria-label={`Delete payment of ${paidLabel}`}
                          onClick={() => onDeletePayment(payment)}
                        >
                          <Trash2Icon aria-hidden />
                        </Button>
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </li>
        );
      })}
    </ul>
  );
};
