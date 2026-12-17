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
import {
  NativeSelect,
  NativeSelectOption,
} from "@/shared/components/ui/native-select";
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
import { UnitFormDialog } from "@/features/rentals/property/components/UnitFormDialog";
import { UnitSelect } from "@/features/rentals/property/components/UnitSelect";
import { useProperties } from "@/features/rentals/property/hooks/useProperties";
import type { IUnit } from "@/features/rentals/property/types/property";
import type { IStayWithUnit, StaySource } from "../types/booking";
import type { IStayFormValues, StayFormErrors } from "../types/bookingForm";
import { useCreateStay } from "../hooks/useCreateStay";
import { useUpdateStay } from "../hooks/useUpdateStay";
import { STAY_SOURCE_LABELS } from "../utils/bookingLabels";
import {
  getStayFormValues,
  getStayTotal,
  validateStayForm,
} from "../utils/validateStayForm";
import { toPriceInput } from "../utils/toPriceInput";
import { BookingPrice } from "./BookingPrice";
import { UnitName } from "@/features/rentals/shared/components/UnitName";

interface IStayFormDialogProps {
  open: boolean;
  onClose: () => void;
  tenantId: string;
  // Edits this stay; books a new one when left out.
  stay?: IStayWithUnit;
}

interface IStayFormProps extends Omit<
  IStayFormDialogProps,
  "open" | "onClose"
> {
  onClose: () => void;
}

const STAY_SOURCES = Object.keys(STAY_SOURCE_LABELS) as StaySource[];

function describeStayTotal(stayTotal: ReturnType<typeof getStayTotal>) {
  if (!stayTotal) return "Enter the dates and nightly rate to see the total.";
  const nights =
    stayTotal.nights === 1 ? "1 night" : `${stayTotal.nights} nights`;
  return `${nights} · ${formatCurrency(stayTotal.total, RENT_CURRENCY)} total`;
}

function getSubmitLabel(isSaving: boolean, isEditing: boolean) {
  if (isSaving) return "Saving…";
  return isEditing ? "Save changes" : "Book stay";
}

export const StayFormDialog = ({
  open,
  onClose,
  ...formProps
}: IStayFormDialogProps) => {
  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
      <DialogContent className="max-h-[90dvh] gap-5 overflow-y-auto p-6 sm:max-w-lg">
        {/* Mounted only while open, so the form starts fresh each time. */}
        <StayForm {...formProps} onClose={onClose} />
      </DialogContent>
    </Dialog>
  );
};

const StayForm = ({ tenantId, stay, onClose }: IStayFormProps) => {
  const { createStay, isCreatingStay } = useCreateStay();
  const { updateStay, isUpdatingStay } = useUpdateStay();
  const isOnline = useOnlineStatus();
  const [values, setValues] = useState(() => getStayFormValues(stay));
  const [errors, setErrors] = useState<StayFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isUnitEditOpen, setIsUnitEditOpen] = useState(false);
  const { properties } = useProperties();

  const isEditing = stay !== undefined;
  // Read from the list, so a price changed in the unit dialog shows at once.
  const selectedUnit = properties
    .flatMap((property) => property.units)
    .find((unit) => unit.id === values.unitId);
  // A new stay takes the unit's rate; a booked one keeps its own.
  const formValues = isEditing
    ? values
    : {
        ...values,
        nightlyRate: toPriceInput(selectedUnit?.defaultNightlyRate ?? null),
      };
  const isSaving = isCreatingStay || isUpdatingStay;

  const setField = <K extends keyof IStayFormValues>(
    field: K,
    value: IStayFormValues[K],
  ) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const handleUnitChange = (unit: IUnit | undefined) => {
    setField("unitId", unit?.id ?? "");
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);

    const result = validateStayForm(formValues);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    if (!isOnline) return;

    const callbacks = {
      onSuccess: () => {
        toast.success(isEditing ? "Stay updated" : "Stay booked");
        onClose();
      },
      onError: (error: Error) => setSubmitError(getErrorMessage(error)),
    };

    if (isEditing) {
      // A stay keeps its unit; only the dates and terms change.
      updateStay({ id: stay.id, payload: result.payload }, callbacks);
    } else {
      createStay(
        { ...result.payload, unitId: result.unitId, tenantId },
        callbacks,
      );
    }
  };

  return (
    <>
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">
            {isEditing ? "Edit stay" : "Book a short stay"}
          </DialogTitle>
          <DialogDescription>
            Paid by the night. The unit is free again on check-out day.
          </DialogDescription>
        </DialogHeader>

        {isEditing ? (
          <p className="text-sm">
            <span className="text-muted-foreground">Unit: </span>
            <UnitName
              label={stay.unit.label}
              propertyName={stay.unit.property.name}
            />
          </p>
        ) : (
          <Field data-invalid={errors.unitId ? true : undefined}>
            <FieldLabel htmlFor="stay-unit">Unit</FieldLabel>
            <UnitSelect
              id="stay-unit"
              value={values.unitId}
              invalid={Boolean(errors.unitId)}
              onChange={handleUnitChange}
            />
            {errors.unitId && <FieldError>{errors.unitId}</FieldError>}
          </Field>
        )}

        <div className="grid gap-5 sm:grid-cols-2">
          <InputField
            id="stay-check-in"
            label="Check-in"
            type="date"
            value={values.checkIn}
            error={errors.checkIn}
            onChange={(value) => setField("checkIn", value)}
          />
          <InputField
            id="stay-check-out"
            label="Check-out"
            type="date"
            value={values.checkOut}
            error={errors.checkOut}
            onChange={(value) => setField("checkOut", value)}
          />
        </div>

        <div className="grid gap-5 sm:grid-cols-3">
          {/* A new stay takes the unit's rate; a booked one keeps its own,
            which editing can change. */}
          {isEditing ? (
            <InputField
              id="stay-rate"
              label="Nightly rate"
              prefix={PESO}
              inputMode="decimal"
              placeholder="Enter the rate"
              value={values.nightlyRate}
              error={errors.nightlyRate}
              onChange={(value) => setField("nightlyRate", value)}
            />
          ) : (
            <BookingPrice
              label="Nightly rate"
              per="a night"
              hasUnit={selectedUnit !== undefined}
              amount={selectedUnit?.defaultNightlyRate ?? null}
              onEditUnit={() => setIsUnitEditOpen(true)}
            />
          )}
          <InputField
            id="stay-cleaning"
            label="Cleaning fee"
            prefix={PESO}
            inputMode="decimal"
            placeholder="None"
            value={values.cleaningFee}
            error={errors.cleaningFee}
            onChange={(value) => setField("cleaningFee", value)}
          />
          <InputField
            id="stay-guests"
            label="Guests"
            inputMode="numeric"
            value={values.guests}
            error={errors.guests}
            onChange={(value) => setField("guests", value)}
          />
        </div>

        <Field>
          <FieldLabel htmlFor="stay-source">Booked through</FieldLabel>
          <NativeSelect
            id="stay-source"
            className="w-full [&_select]:h-10"
            value={values.source}
            onChange={(event) =>
              setField("source", event.target.value as StaySource)
            }
          >
            {STAY_SOURCES.map((source) => (
              <NativeSelectOption key={source} value={source}>
                {STAY_SOURCE_LABELS[source]}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>

        <p
          aria-live="polite"
          className="rounded-lg bg-muted px-3 py-2 text-sm tabular-nums"
        >
          {describeStayTotal(getStayTotal(formValues))}
        </p>

        <Field data-invalid={errors.notes ? true : undefined}>
          <FieldLabel htmlFor="stay-notes">Notes</FieldLabel>
          <Textarea
            id="stay-notes"
            placeholder="Arrival time, booking code…"
            value={values.notes}
            onChange={(event) => setField("notes", event.target.value)}
            aria-invalid={errors.notes ? true : undefined}
          />
          {errors.notes && <FieldError>{errors.notes}</FieldError>}
        </Field>

        {!isOnline && <OfflineSaveNotice actionLabel="save the stay" />}

        {submitError && (
          <Alert variant="destructive">
            <CircleAlertIcon aria-hidden />
            <AlertDescription>
              Couldn&apos;t save the stay. {submitError}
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

      {/* Beside the form, not inside: the unit form's submit must not
          bubble into this one. */}
      {selectedUnit && (
        <UnitFormDialog
          open={isUnitEditOpen}
          onClose={() => setIsUnitEditOpen(false)}
          propertyId={selectedUnit.propertyId}
          unit={selectedUnit}
        />
      )}
    </>
  );
};
