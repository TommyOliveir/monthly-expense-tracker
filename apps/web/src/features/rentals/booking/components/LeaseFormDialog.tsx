"use client";

import { type FormEvent, useState } from "react";
import { CircleAlertIcon } from "lucide-react";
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
import { Field, FieldError, FieldLabel } from "@/shared/components/ui/field";
import { Spinner } from "@/shared/components/ui/spinner";
import { Textarea } from "@/shared/components/ui/textarea";
import { formatCurrency } from "@/shared/lib/format";
import { getErrorMessage } from "@/shared/lib/getErrorMessage";
import {
  PESO,
  RENT_CURRENCY,
} from "@/features/rentals/shared/constants/rentCurrency";
import { InputField } from "@/features/rentals/shared/components/InputField";
import { OfflineSaveNotice } from "@/features/core/pwa/components/OfflineSaveNotice";
import { useOnlineStatus } from "@/features/core/pwa/hooks/useOnlineStatus";
import { UnitSelect } from "@/features/rentals/property/components/UnitSelect";
import type { IUnit } from "@/features/rentals/property/types/property";
import type { ILeaseWithUnit } from "../types/booking";
import type { ILeaseFormValues, LeaseFormErrors } from "../types/bookingForm";
import { useCreateLease } from "../hooks/useCreateLease";
import { useUpdateLease } from "../hooks/useUpdateLease";
import {
  getLeaseFormValues,
  getSuggestedDeposit,
  validateLeaseForm,
} from "../utils/validateLeaseForm";

interface ILeaseFormDialogProps {
  open: boolean;
  onClose: () => void;
  tenantId: string;
  // Edits this lease; starts a new one when left out.
  lease?: ILeaseWithUnit;
}

interface ILeaseFormProps extends Omit<
  ILeaseFormDialogProps,
  "open" | "onClose"
> {
  onClose: () => void;
}

// Picking a unit fills in its usual rent if none is typed yet.
function prefillRent(typedRent: string, unit: IUnit | undefined) {
  if (typedRent || !unit || unit.defaultMonthlyRent === null) return typedRent;
  return String(unit.defaultMonthlyRent);
}

function getSubmitLabel(isSaving: boolean, isEditing: boolean) {
  if (isSaving) return "Saving…";
  return isEditing ? "Save changes" : "Add lease";
}

export const LeaseFormDialog = ({
  open,
  onClose,
  ...formProps
}: ILeaseFormDialogProps) => {
  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
      <DialogContent className="max-h-[90dvh] gap-5 overflow-y-auto p-6 sm:max-w-lg">
        {/* Mounted only while open, so the form starts fresh each time. */}
        <LeaseForm {...formProps} onClose={onClose} />
      </DialogContent>
    </Dialog>
  );
};

const LeaseForm = ({ tenantId, lease, onClose }: ILeaseFormProps) => {
  const { createLease, isCreatingLease } = useCreateLease();
  const { updateLease, isUpdatingLease } = useUpdateLease();
  const isOnline = useOnlineStatus();
  const [values, setValues] = useState(() => getLeaseFormValues(lease));
  const [errors, setErrors] = useState<LeaseFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  const isEditing = lease !== undefined;
  const isSaving = isCreatingLease || isUpdatingLease;
  const suggestedDeposit = getSuggestedDeposit(values);

  const setField = (field: keyof ILeaseFormValues, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const handleUnitChange = (unit: IUnit | undefined) => {
    setValues((current) => ({
      ...current,
      unitId: unit?.id ?? "",
      monthlyRent: prefillRent(current.monthlyRent, unit),
    }));
    setErrors((current) => ({ ...current, unitId: undefined }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);

    const result = validateLeaseForm(values);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    if (!isOnline) return;

    const callbacks = {
      onSuccess: () => {
        toast.success(isEditing ? "Lease updated" : "Lease added");
        onClose();
      },
      onError: (error: Error) => setSubmitError(getErrorMessage(error)),
    };

    if (isEditing) {
      // A lease keeps its unit; only the terms change.
      updateLease({ id: lease.id, payload: result.payload }, callbacks);
    } else {
      createLease(
        { ...result.payload, unitId: result.unitId, tenantId },
        callbacks,
      );
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      <DialogHeader>
        <DialogTitle className="font-display text-xl">
          {isEditing ? "Edit lease" : "Add a long-term lease"}
        </DialogTitle>
        <DialogDescription>
          Monthly rent for a unit. It can&apos;t overlap another lease or stay
          on the same unit.
        </DialogDescription>
      </DialogHeader>

      {isEditing ? (
        <p className="text-sm">
          <span className="text-muted-foreground">Unit: </span>
          {lease.unit.property.name} · Unit {lease.unit.label}
        </p>
      ) : (
        <Field data-invalid={errors.unitId ? true : undefined}>
          <FieldLabel htmlFor="lease-unit">Unit</FieldLabel>
          <UnitSelect
            id="lease-unit"
            value={values.unitId}
            invalid={Boolean(errors.unitId)}
            onChange={handleUnitChange}
          />
          {errors.unitId && <FieldError>{errors.unitId}</FieldError>}
        </Field>
      )}

      <div className="grid gap-5 sm:grid-cols-2">
        <InputField
          id="lease-start"
          label="First day"
          type="date"
          value={values.startDate}
          error={errors.startDate}
          onChange={(value) => setField("startDate", value)}
        />
        <InputField
          id="lease-end"
          label="Last day"
          type="date"
          value={values.endDate}
          error={errors.endDate}
          hint="Leave empty for month-to-month."
          onChange={(value) => setField("endDate", value)}
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <InputField
          id="lease-rent"
          label="Monthly rent"
          prefix={PESO}
          inputMode="decimal"
          placeholder="18,000"
          value={values.monthlyRent}
          error={errors.monthlyRent}
          onChange={(value) => setField("monthlyRent", value)}
        />
        <InputField
          id="lease-due-day"
          label="Due every month on day"
          inputMode="numeric"
          value={values.dueDay}
          error={errors.dueDay}
          hint="1 to 28, so every month has it."
          onChange={(value) => setField("dueDay", value)}
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-3">
        <InputField
          id="lease-advance"
          label="Months advance"
          inputMode="numeric"
          value={values.advanceMonths}
          error={errors.advanceMonths}
          onChange={(value) => setField("advanceMonths", value)}
        />
        <InputField
          id="lease-deposit-months"
          label="Months deposit"
          inputMode="numeric"
          value={values.depositMonths}
          error={errors.depositMonths}
          onChange={(value) => setField("depositMonths", value)}
        />
        <InputField
          id="lease-deposit"
          label="Deposit"
          prefix={PESO}
          inputMode="decimal"
          placeholder={
            suggestedDeposit === null ? "" : String(suggestedDeposit)
          }
          value={values.depositAmount}
          error={errors.depositAmount}
          hint={
            suggestedDeposit === null
              ? undefined
              : `Empty: ${formatCurrency(suggestedDeposit, RENT_CURRENCY)}`
          }
          onChange={(value) => setField("depositAmount", value)}
        />
      </div>

      <Field data-invalid={errors.notes ? true : undefined}>
        <FieldLabel htmlFor="lease-notes">Notes</FieldLabel>
        <Textarea
          id="lease-notes"
          placeholder="Parking slot, inclusions, utilities…"
          value={values.notes}
          onChange={(event) => setField("notes", event.target.value)}
          aria-invalid={errors.notes ? true : undefined}
        />
        {errors.notes && <FieldError>{errors.notes}</FieldError>}
      </Field>

      {!isOnline && <OfflineSaveNotice actionLabel="save the lease" />}

      {submitError && (
        <Alert variant="destructive">
          <CircleAlertIcon aria-hidden />
          <AlertDescription>
            Couldn&apos;t save the lease. {submitError}
          </AlertDescription>
        </Alert>
      )}

      <DialogFooter className="-mx-6 -mb-6 px-6">
        <DialogClose
          render={<Button variant="outline" className="h-10 px-4" />}
          disabled={isSaving}
        >
          Cancel
        </DialogClose>
        <Button
          type="submit"
          className="h-10 px-4"
          disabled={isSaving || !isOnline}
        >
          {isSaving && <Spinner aria-hidden />}
          {getSubmitLabel(isSaving, isEditing)}
        </Button>
      </DialogFooter>
    </form>
  );
};
