"use client";

import { type FormEvent, useState } from "react";
import { CircleAlertIcon, InfoIcon } from "lucide-react";
import { toast } from "sonner";
import { Alert, AlertDescription } from "@/shared/components/ui/alert";
import { Button } from "@/shared/components/ui/button";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/shared/components/ui/dialog";
import { Spinner } from "@/shared/components/ui/spinner";
import { isCalendarDate } from "@/shared/lib/calendarDate";
import { formatCurrency, formatManilaDate } from "@/shared/lib/format";
import { getErrorMessage } from "@/shared/lib/getErrorMessage";
import type { IYearMonth } from "@/shared/lib/yearMonth";
import { InputField } from "@/features/rentals/shared/components/InputField";
import {
  PESO,
  RENT_CURRENCY,
} from "@/features/rentals/shared/constants/rentCurrency";
import { OfflineSaveNotice } from "@/features/core/pwa/components/OfflineSaveNotice";
import { useOnlineStatus } from "@/features/core/pwa/hooks/useOnlineStatus";
import type { IInternetRow, IUtilityLease } from "../types/utility";
import type {
  IInternetBillFormValues,
  InternetBillFormErrors,
} from "../types/utilityForm";
import { useSaveInternetBill } from "../hooks/useSaveInternetBill";
import {
  describeDueDate,
  describePaymentsMonth,
} from "../utils/describeBillDue";
import {
  describeInternetUnbilled,
  getInternetBillFormValues,
  validateInternetBillForm,
} from "../utils/internetBillForm";
import { getNextRentDate } from "../utils/meterReadingForm";
import { getLeaseOnDay } from "../utils/utilityLease";
import { UnitName } from "@/features/rentals/shared/components/UnitName";
import { PersonName } from "@/features/rentals/shared/components/PersonName";

interface IInternetBillFormDialogProps {
  open: boolean;
  onClose: () => void;
  row: IInternetRow | null;
  month: IYearMonth;
  suggestedBilledOn: string;
}

interface IInternetBillFormProps {
  row: IInternetRow;
  month: IYearMonth;
  suggestedBilledOn: string;
  onClose: () => void;
}

function money(amount: number) {
  return formatCurrency(amount, RENT_CURRENCY);
}

function describeNotBilled(lease: IUtilityLease | null) {
  if (lease?.lastDay) {
    return `${lease.tenant.fullName}'s lease ended on ${formatManilaDate(lease.lastDay)}, so a bill dated after that day isn't billed to them.`;
  }
  return "No lease covers this unit on that day, so the bill is saved without charging anyone.";
}

function getSubmitLabel(isSaving: boolean, hasLease: boolean) {
  if (isSaving) return "Saving…";
  return hasLease ? "Save and bill" : "Save bill";
}

export const InternetBillFormDialog = ({
  open,
  onClose,
  row,
  month,
  suggestedBilledOn,
}: IInternetBillFormDialogProps) => {
  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
      <DialogContent className="max-h-[90dvh] gap-5 overflow-y-auto p-6 sm:max-w-md">
        {/* Mounted only while open, so the form starts fresh each time. */}
        {row && (
          <InternetBillForm
            row={row}
            month={month}
            suggestedBilledOn={suggestedBilledOn}
            onClose={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  );
};

const InternetBillForm = ({
  row,
  month,
  suggestedBilledOn,
  onClose,
}: IInternetBillFormProps) => {
  const { saveInternetBill, isSavingInternetBill } = useSaveInternetBill();
  const isOnline = useOnlineStatus();
  const [values, setValues] = useState(() =>
    getInternetBillFormValues(row, suggestedBilledOn),
  );
  const [errors, setErrors] = useState<InternetBillFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const rentDay = row.lease?.dueDay ?? null;
  // A tenant who moved out is billed only up to their last day.
  const billedLease = getLeaseOnDay(row.lease, values.billedOn);
  // Until the owner picks a due date, it follows the bill day.
  const [isDueDatePicked, setIsDueDatePicked] = useState(
    () =>
      rentDay !== null &&
      values.dueDate !== getNextRentDate(values.billedOn, rentDay),
  );

  const setField = (field: keyof IInternetBillFormValues, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const handleBilledOnChange = (billedOn: string) => {
    setValues((current) => ({
      ...current,
      billedOn,
      dueDate:
        rentDay !== null && !isDueDatePicked && isCalendarDate(billedOn)
          ? getNextRentDate(billedOn, rentDay)
          : current.dueDate,
    }));
    setErrors((current) => ({ ...current, billedOn: undefined }));
  };

  const handleDueDateChange = (dueDate: string) => {
    setIsDueDatePicked(true);
    setField("dueDate", dueDate);
  };

  const handleSaved = (saved: IInternetRow) => {
    if (saved.bill && saved.lease) {
      const due = saved.bill.dueDate.slice(0, 10);
      toast.success(
        `Billed ${money(saved.bill.amountDue)} to ${saved.lease.tenant.fullName}`,
        {
          description: `Due ${formatManilaDate(saved.bill.dueDate)}. ${describePaymentsMonth(due)}`,
        },
      );
    } else {
      toast.success("Internet bill saved", {
        description: describeInternetUnbilled(saved) ?? undefined,
      });
    }
    onClose();
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);

    // The due date is hidden, and not sent, when nobody is billed.
    const result = validateInternetBillForm(
      billedLease ? values : { ...values, dueDate: "" },
      month,
    );
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    if (!isOnline) return;

    saveInternetBill(
      { ...result.payload, ...month, unitId: row.unit.id },
      {
        onSuccess: handleSaved,
        onError: (error) => setSubmitError(getErrorMessage(error)),
      },
    );
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      <DialogHeader>
        <DialogTitle className="font-display text-xl">
          Internet bill
        </DialogTitle>
        <DialogDescription>
          <UnitName
            label={row.unit.label}
            propertyName={row.unit.property.name}
          />
          {billedLease && (
            <>
              . Billed to <PersonName name={billedLease.tenant.fullName} />.
            </>
          )}
        </DialogDescription>
      </DialogHeader>

      {!billedLease && (
        <Alert>
          <InfoIcon aria-hidden />
          <AlertDescription>{describeNotBilled(row.lease)}</AlertDescription>
        </Alert>
      )}

      <InputField
        id="internet-amount"
        label="Amount for the month"
        prefix={PESO}
        inputMode="decimal"
        placeholder="Enter the amount"
        value={values.amount}
        error={errors.amount}
        hint={
          row.suggestedAmount !== null && !row.entry
            ? "Last month's amount. Change it if this month's bill is different."
            : undefined
        }
        onChange={(value) => setField("amount", value)}
      />

      <div className="grid gap-5 sm:grid-cols-2">
        <InputField
          id="internet-billed-on"
          label="Billed on"
          type="date"
          value={values.billedOn}
          error={errors.billedOn}
          onChange={handleBilledOnChange}
        />
        {billedLease && (
          <InputField
            id="internet-due-date"
            label="Due on"
            type="date"
            value={values.dueDate}
            error={errors.dueDate}
            hint={describeDueDate(
              values.dueDate,
              values.billedOn,
              billedLease.dueDay,
            )}
            onChange={handleDueDateChange}
          />
        )}
      </div>

      {!isOnline && <OfflineSaveNotice actionLabel="save the bill" />}

      {submitError && (
        <Alert variant="destructive">
          <CircleAlertIcon aria-hidden />
          <AlertDescription>
            Couldn&apos;t save the bill. {submitError}
          </AlertDescription>
        </Alert>
      )}

      <DialogFooter className="-mx-6 -mb-6 px-6">
        <DialogClose
          render={<Button variant="outline" className="h-10 px-4" />}
          disabled={isSavingInternetBill}
        >
          Cancel
        </DialogClose>
        <Button
          type="submit"
          className="h-10 px-4"
          disabled={isSavingInternetBill || !isOnline}
        >
          {isSavingInternetBill && <Spinner aria-hidden />}
          {getSubmitLabel(isSavingInternetBill, billedLease !== null)}
        </Button>
      </DialogFooter>
    </form>
  );
};
