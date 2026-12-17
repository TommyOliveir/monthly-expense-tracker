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
import type { IMeterRow, IUtilityLease } from "../types/utility";
import type {
  IMeterReadingFormValues,
  MeterReadingFormErrors,
} from "../types/utilityForm";
import { useSaveMeterReading } from "../hooks/useSaveMeterReading";
import {
  describeDueDate,
  describePaymentsMonth,
} from "../utils/describeBillDue";
import { describeUnbilled, describeUsage } from "../utils/describeMeterRow";
import {
  getMeterReadingFormValues,
  getNextRentDate,
  previewMeterBill,
  validateMeterReadingForm,
} from "../utils/meterReadingForm";
import { USAGE_UNITS, UTILITY_LABELS } from "../utils/utilityLabels";
import { getLeaseOnDay } from "../utils/utilityLease";
import { UnitName } from "@/features/rentals/shared/components/UnitName";
import { PersonName } from "@/features/rentals/shared/components/PersonName";

interface IMeterReadingFormDialogProps {
  open: boolean;
  onClose: () => void;
  row: IMeterRow | null;
  month: IYearMonth;
  suggestedReadOn: string;
}

interface IMeterReadingFormProps {
  row: IMeterRow;
  month: IYearMonth;
  suggestedReadOn: string;
  onClose: () => void;
}

const RATE_HINTS = {
  ELECTRICITY: "From your own electric bill: its total ÷ the kWh used.",
  WATER: "From your own water bill: its total ÷ the cubic meters used.",
};

function money(amount: number) {
  return formatCurrency(amount, RENT_CURRENCY);
}

function describeNotBilled(lease: IUtilityLease | null) {
  if (lease?.lastDay) {
    return `${lease.tenant.fullName}'s lease ended on ${formatManilaDate(lease.lastDay)}, so a reading dated after that day isn't billed to them.`;
  }
  return "No lease covers this unit on that day, so the reading is saved without a bill.";
}

function getSubmitLabel(isSaving: boolean, hasLease: boolean) {
  if (isSaving) return "Saving…";
  return hasLease ? "Save and bill" : "Save reading";
}

export const MeterReadingFormDialog = ({
  open,
  onClose,
  row,
  month,
  suggestedReadOn,
}: IMeterReadingFormDialogProps) => {
  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
      <DialogContent className="max-h-[90dvh] gap-5 overflow-y-auto p-6 sm:max-w-md">
        {/* Mounted only while open, so the form starts fresh each time. */}
        {row && (
          <MeterReadingForm
            row={row}
            month={month}
            suggestedReadOn={suggestedReadOn}
            onClose={onClose}
          />
        )}
      </DialogContent>
    </Dialog>
  );
};

const MeterReadingForm = ({
  row,
  month,
  suggestedReadOn,
  onClose,
}: IMeterReadingFormProps) => {
  const { saveMeterReading, isSavingMeterReading } = useSaveMeterReading();
  const isOnline = useOnlineStatus();
  const [values, setValues] = useState(() =>
    getMeterReadingFormValues(row, suggestedReadOn),
  );
  const [errors, setErrors] = useState<MeterReadingFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const rentDay = row.lease?.dueDay ?? null;
  // A tenant who moved out is billed only up to their last day.
  const billedLease = getLeaseOnDay(row.lease, values.readOn);
  // Until the owner picks a due date, it follows the reading day.
  const [isDueDatePicked, setIsDueDatePicked] = useState(
    () =>
      rentDay !== null &&
      values.dueDate !== getNextRentDate(values.readOn, rentDay),
  );

  const utilityLabel = UTILITY_LABELS[row.utility];
  const unit = USAGE_UNITS[row.utility];
  const preview = previewMeterBill(values);

  const setField = (field: keyof IMeterReadingFormValues, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const handleReadOnChange = (readOn: string) => {
    setValues((current) => ({
      ...current,
      readOn,
      dueDate:
        rentDay !== null && !isDueDatePicked && isCalendarDate(readOn)
          ? getNextRentDate(readOn, rentDay)
          : current.dueDate,
    }));
    setErrors((current) => ({ ...current, readOn: undefined }));
  };

  const handleDueDateChange = (dueDate: string) => {
    setIsDueDatePicked(true);
    setField("dueDate", dueDate);
  };

  const handleSaved = (saved: IMeterRow) => {
    if (saved.bill && saved.lease) {
      const due = saved.bill.dueDate.slice(0, 10);
      toast.success(
        `Billed ${money(saved.bill.amountDue)} to ${saved.lease.tenant.fullName}`,
        {
          description: `Due ${formatManilaDate(saved.bill.dueDate)}. ${describePaymentsMonth(due)}`,
        },
      );
    } else {
      toast.success("Reading saved", {
        description: describeUnbilled(saved) ?? undefined,
      });
    }
    onClose();
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);

    // The due date is hidden, and not sent, when nobody is billed.
    const result = validateMeterReadingForm(
      billedLease ? values : { ...values, dueDate: "" },
      month,
    );
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    if (!isOnline) return;

    saveMeterReading(
      {
        ...result.payload,
        ...month,
        unitId: row.unit.id,
        utility: row.utility,
      },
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
          {utilityLabel} reading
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

      <div className="grid gap-5 sm:grid-cols-2">
        <InputField
          id="meter-read-on"
          label="Read on"
          type="date"
          value={values.readOn}
          error={errors.readOn}
          onChange={handleReadOnChange}
        />
        {billedLease && (
          <InputField
            id="meter-due-date"
            label="Due on"
            type="date"
            value={values.dueDate}
            error={errors.dueDate}
            hint={describeDueDate(
              values.dueDate,
              values.readOn,
              billedLease.dueDay,
            )}
            onChange={handleDueDateChange}
          />
        )}
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <InputField
          id="meter-previous"
          label={`Previous (${unit})`}
          inputMode="decimal"
          value={values.previousReading}
          error={errors.previousReading}
          hint={
            row.suggestedPrevious === null && !row.reading
              ? "First reading: what the meter showed at the start."
              : undefined
          }
          onChange={(value) => setField("previousReading", value)}
        />
        <InputField
          id="meter-current"
          label={`Current (${unit})`}
          inputMode="decimal"
          value={values.currentReading}
          error={errors.currentReading}
          onChange={(value) => setField("currentReading", value)}
        />
      </div>

      <InputField
        id="meter-rate"
        label={`Rate per ${unit}`}
        prefix={PESO}
        inputMode="decimal"
        placeholder="Enter the rate"
        value={values.rate}
        error={errors.rate}
        hint={RATE_HINTS[row.utility]}
        onChange={(value) => setField("rate", value)}
      />

      <p
        aria-live="polite"
        className="rounded-lg bg-muted px-3 py-2 text-sm tabular-nums"
      >
        {preview ? (
          <>
            {describeUsage(row.utility, preview.usage, preview.rate)} ={" "}
            <span className="font-medium">{money(preview.amount)}</span>
          </>
        ) : (
          <span className="text-muted-foreground">
            Enter both readings and the rate to see the bill.
          </span>
        )}
      </p>

      {!isOnline && <OfflineSaveNotice actionLabel="save the reading" />}

      {submitError && (
        <Alert variant="destructive">
          <CircleAlertIcon aria-hidden />
          <AlertDescription>
            Couldn&apos;t save the reading. {submitError}
          </AlertDescription>
        </Alert>
      )}

      <DialogFooter className="-mx-6 -mb-6 px-6">
        <DialogClose
          render={<Button variant="outline" className="h-10 px-4" />}
          disabled={isSavingMeterReading}
        >
          Cancel
        </DialogClose>
        <Button
          type="submit"
          className="h-10 px-4"
          disabled={isSavingMeterReading || !isOnline}
        >
          {isSavingMeterReading && <Spinner aria-hidden />}
          {getSubmitLabel(isSavingMeterReading, billedLease !== null)}
        </Button>
      </DialogFooter>
    </form>
  );
};
