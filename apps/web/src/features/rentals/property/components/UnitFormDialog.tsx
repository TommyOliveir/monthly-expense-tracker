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
import { Input } from "@/shared/components/ui/input";
import {
  NativeSelect,
  NativeSelectOption,
} from "@/shared/components/ui/native-select";
import { Spinner } from "@/shared/components/ui/spinner";
import { getErrorMessage } from "@/shared/lib/getErrorMessage";
import { InputField } from "@/features/rentals/shared/components/InputField";
import { PESO } from "@/features/rentals/shared/constants/rentCurrency";
import { OfflineSaveNotice } from "@/features/core/pwa/components/OfflineSaveNotice";
import { useOnlineStatus } from "@/features/core/pwa/hooks/useOnlineStatus";
import type { IUnit, ManualUnitStatus } from "../types/property";
import type { IUnitFormValues, UnitFormErrors } from "../types/propertyForm";
import { useCreateUnit } from "../hooks/useCreateUnit";
import { useUpdateUnit } from "../hooks/useUpdateUnit";
import {
  MANUAL_UNIT_STATUSES,
  UNIT_STATUS_LABELS,
} from "../utils/propertyLabels";
import { getUnitFormValues, validateUnitForm } from "../utils/validateUnitForm";

interface IUnitFormDialogProps {
  open: boolean;
  onClose: () => void;
  propertyId: string;
  // Edits this unit; adds a new one when left out.
  unit?: IUnit;
}

interface IUnitFormProps extends Omit<
  IUnitFormDialogProps,
  "open" | "onClose"
> {
  onClose: () => void;
}

function getSubmitLabel(isSaving: boolean, isEditing: boolean) {
  if (isSaving) return "Saving…";
  return isEditing ? "Save changes" : "Add unit";
}

export const UnitFormDialog = ({
  open,
  onClose,
  ...formProps
}: IUnitFormDialogProps) => {
  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
      <DialogContent className="max-h-[90dvh] gap-5 overflow-y-auto p-6 sm:max-w-lg">
        {/* Mounted only while open, so the form starts fresh each time. */}
        <UnitForm {...formProps} onClose={onClose} />
      </DialogContent>
    </Dialog>
  );
};

const UnitForm = ({ propertyId, unit, onClose }: IUnitFormProps) => {
  const { createUnit, isCreatingUnit } = useCreateUnit();
  const { updateUnit, isUpdatingUnit } = useUpdateUnit();
  const isOnline = useOnlineStatus();
  const [values, setValues] = useState(() => getUnitFormValues(unit));
  const [errors, setErrors] = useState<UnitFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  const isEditing = unit !== undefined;
  const isSaving = isCreatingUnit || isUpdatingUnit;

  const setField = <K extends keyof IUnitFormValues>(
    field: K,
    value: IUnitFormValues[K],
  ) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);

    const result = validateUnitForm(values);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    if (!isOnline) return;

    const callbacks = {
      onSuccess: (saved: IUnit) => {
        toast.success(
          isEditing
            ? `Unit ${saved.label} updated`
            : `Unit ${saved.label} added`,
        );
        onClose();
      },
      onError: (error: Error) => setSubmitError(getErrorMessage(error)),
    };

    if (isEditing) {
      updateUnit({ id: unit.id, payload: result.payload }, callbacks);
    } else {
      createUnit({ propertyId, payload: result.payload }, callbacks);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      <DialogHeader>
        <DialogTitle className="font-display text-xl">
          {isEditing ? `Edit unit ${unit.label}` : "Add a unit"}
        </DialogTitle>
        <DialogDescription>
          Only the unit number is required. Rents are the usual asking price.
          The unit shows as occupied by itself while a lease or stay covers
          today.
        </DialogDescription>
      </DialogHeader>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field data-invalid={errors.label ? true : undefined}>
          <FieldLabel htmlFor="unit-label">Unit number</FieldLabel>
          <Input
            id="unit-label"
            className="h-10"
            autoFocus
            placeholder="12B"
            value={values.label}
            onChange={(event) => setField("label", event.target.value)}
            aria-invalid={errors.label ? true : undefined}
          />
          {errors.label && <FieldError>{errors.label}</FieldError>}
        </Field>
        <Field>
          <FieldLabel htmlFor="unit-status">Availability</FieldLabel>
          <NativeSelect
            id="unit-status"
            className="w-full [&_select]:h-10"
            value={values.status}
            onChange={(event) =>
              setField("status", event.target.value as ManualUnitStatus)
            }
          >
            {MANUAL_UNIT_STATUSES.map((status) => (
              <NativeSelectOption key={status} value={status}>
                {UNIT_STATUS_LABELS[status]}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
      </div>

      <div className="grid grid-cols-2 gap-5 sm:grid-cols-4">
        <InputField
          inputMode="decimal"
          id="unit-floor"
          label="Floor"
          value={values.floor}
          error={errors.floor}
          onChange={(value) => setField("floor", value)}
        />
        <InputField
          inputMode="decimal"
          id="unit-area"
          label="Area (m²)"
          value={values.areaSqm}
          error={errors.areaSqm}
          onChange={(value) => setField("areaSqm", value)}
        />
        <InputField
          inputMode="decimal"
          id="unit-bedrooms"
          label="Bedrooms"
          value={values.bedrooms}
          error={errors.bedrooms}
          onChange={(value) => setField("bedrooms", value)}
        />
        <InputField
          inputMode="decimal"
          id="unit-bathrooms"
          label="Baths"
          value={values.bathrooms}
          error={errors.bathrooms}
          onChange={(value) => setField("bathrooms", value)}
        />
      </div>

      <Field>
        <FieldLabel htmlFor="unit-furnished">Furnishing</FieldLabel>
        <NativeSelect
          id="unit-furnished"
          className="w-full [&_select]:h-10"
          value={values.furnished ? "yes" : "no"}
          onChange={(event) =>
            setField("furnished", event.target.value === "yes")
          }
        >
          <NativeSelectOption value="no">Unfurnished</NativeSelectOption>
          <NativeSelectOption value="yes">Furnished</NativeSelectOption>
        </NativeSelect>
      </Field>

      {/* Units with their own meter or internet are billed on Utilities. */}
      <div className="grid gap-5 sm:grid-cols-3">
        <Field>
          <FieldLabel htmlFor="unit-electric-meter">Electricity</FieldLabel>
          <NativeSelect
            id="unit-electric-meter"
            className="w-full [&_select]:h-10"
            value={values.hasElectricMeter ? "yes" : "no"}
            onChange={(event) =>
              setField("hasElectricMeter", event.target.value === "yes")
            }
          >
            <NativeSelectOption value="no">No sub-meter</NativeSelectOption>
            <NativeSelectOption value="yes">Own sub-meter</NativeSelectOption>
          </NativeSelect>
        </Field>
        <Field>
          <FieldLabel htmlFor="unit-water-meter">Water</FieldLabel>
          <NativeSelect
            id="unit-water-meter"
            className="w-full [&_select]:h-10"
            value={values.hasWaterMeter ? "yes" : "no"}
            onChange={(event) =>
              setField("hasWaterMeter", event.target.value === "yes")
            }
          >
            <NativeSelectOption value="no">No sub-meter</NativeSelectOption>
            <NativeSelectOption value="yes">Own sub-meter</NativeSelectOption>
          </NativeSelect>
        </Field>
        <Field>
          <FieldLabel htmlFor="unit-internet">Internet</FieldLabel>
          <NativeSelect
            id="unit-internet"
            className="w-full [&_select]:h-10"
            value={values.hasInternet ? "yes" : "no"}
            onChange={(event) =>
              setField("hasInternet", event.target.value === "yes")
            }
          >
            <NativeSelectOption value="no">Not provided</NativeSelectOption>
            <NativeSelectOption value="yes">Billed monthly</NativeSelectOption>
          </NativeSelect>
        </Field>
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <InputField
          inputMode="decimal"
          id="unit-monthly-rent"
          label="Monthly rent"
          prefix={PESO}
          placeholder="Optional"
          value={values.defaultMonthlyRent}
          error={errors.defaultMonthlyRent}
          onChange={(value) => setField("defaultMonthlyRent", value)}
        />
        <InputField
          inputMode="decimal"
          id="unit-nightly-rate"
          label="Nightly rate"
          prefix={PESO}
          placeholder="Optional"
          value={values.defaultNightlyRate}
          error={errors.defaultNightlyRate}
          onChange={(value) => setField("defaultNightlyRate", value)}
        />
      </div>

      {!isOnline && <OfflineSaveNotice actionLabel="save the unit" />}

      {submitError && (
        <Alert variant="destructive">
          <CircleAlertIcon aria-hidden />
          <AlertDescription>
            Couldn&apos;t save the unit. {submitError}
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
