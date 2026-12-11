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
import { Textarea } from "@/shared/components/ui/textarea";
import { getErrorMessage } from "@/shared/lib/getErrorMessage";
import { OfflineSaveNotice } from "@/features/core/pwa/components/OfflineSaveNotice";
import { useOnlineStatus } from "@/features/core/pwa/hooks/useOnlineStatus";
import type { IProperty, PropertyType } from "../types/property";
import type {
  IPropertyFormValues,
  PropertyFormErrors,
} from "../types/propertyForm";
import { useCreateProperty } from "../hooks/useCreateProperty";
import { useUpdateProperty } from "../hooks/useUpdateProperty";
import { PROPERTY_TYPE_LABELS } from "../utils/propertyLabels";
import {
  getPropertyFormValues,
  validatePropertyForm,
} from "../utils/validatePropertyForm";

interface IPropertyFormDialogProps {
  open: boolean;
  onClose: () => void;
  // Edits this property; adds a new one when left out.
  property?: IProperty;
  onSaved?: (property: IProperty) => void;
}

interface IPropertyFormProps extends Omit<
  IPropertyFormDialogProps,
  "open" | "onClose"
> {
  onClose: () => void;
}

const PROPERTY_TYPES = Object.keys(PROPERTY_TYPE_LABELS) as PropertyType[];

function getSubmitLabel(isSaving: boolean, isEditing: boolean) {
  if (isSaving) return "Saving…";
  return isEditing ? "Save changes" : "Add property";
}

export const PropertyFormDialog = ({
  open,
  onClose,
  ...formProps
}: IPropertyFormDialogProps) => {
  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
      <DialogContent className="max-h-[90dvh] gap-5 overflow-y-auto p-6 sm:max-w-lg">
        {/* Mounted only while open, so the form starts fresh each time. */}
        <PropertyForm {...formProps} onClose={onClose} />
      </DialogContent>
    </Dialog>
  );
};

const PropertyForm = ({ property, onSaved, onClose }: IPropertyFormProps) => {
  const { createProperty, isCreatingProperty } = useCreateProperty();
  const { updateProperty, isUpdatingProperty } = useUpdateProperty();
  const isOnline = useOnlineStatus();
  const [values, setValues] = useState(() => getPropertyFormValues(property));
  const [errors, setErrors] = useState<PropertyFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  const isEditing = property !== undefined;
  const isSaving = isCreatingProperty || isUpdatingProperty;

  const setField = <K extends keyof IPropertyFormValues>(
    field: K,
    value: IPropertyFormValues[K],
  ) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);

    const result = validatePropertyForm(values);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    if (!isOnline) return;

    const callbacks = {
      onSuccess: (saved: IProperty) => {
        toast.success(isEditing ? "Property updated" : "Property added", {
          description: saved.name,
        });
        onSaved?.(saved);
        onClose();
      },
      onError: (error: Error) => setSubmitError(getErrorMessage(error)),
    };

    if (isEditing) {
      updateProperty({ id: property.id, payload: result.payload }, callbacks);
    } else {
      createProperty(result.payload, callbacks);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      <DialogHeader>
        <DialogTitle className="font-display text-xl">
          {isEditing ? "Edit property" : "Add a property"}
        </DialogTitle>
        <DialogDescription>
          A building or house you rent out. You add its units next.
        </DialogDescription>
      </DialogHeader>

      <Field data-invalid={errors.name ? true : undefined}>
        <FieldLabel htmlFor="property-name">Name</FieldLabel>
        <Input
          id="property-name"
          className="h-10"
          autoFocus
          placeholder="Lafayette Park Square"
          value={values.name}
          onChange={(event) => setField("name", event.target.value)}
          aria-invalid={errors.name ? true : undefined}
        />
        {errors.name && <FieldError>{errors.name}</FieldError>}
      </Field>

      <Field>
        <FieldLabel htmlFor="property-type">Type</FieldLabel>
        <NativeSelect
          id="property-type"
          className="w-full [&_select]:h-10"
          value={values.type}
          onChange={(event) =>
            setField("type", event.target.value as PropertyType)
          }
        >
          {PROPERTY_TYPES.map((type) => (
            <NativeSelectOption key={type} value={type}>
              {PROPERTY_TYPE_LABELS[type]}
            </NativeSelectOption>
          ))}
        </NativeSelect>
      </Field>

      <Field data-invalid={errors.addressLine ? true : undefined}>
        <FieldLabel htmlFor="property-address">Street address</FieldLabel>
        <Input
          id="property-address"
          className="h-10"
          autoComplete="street-address"
          placeholder="Megaworld Blvd, Iloilo Business Park"
          value={values.addressLine}
          onChange={(event) => setField("addressLine", event.target.value)}
          aria-invalid={errors.addressLine ? true : undefined}
        />
        {errors.addressLine && <FieldError>{errors.addressLine}</FieldError>}
      </Field>

      <div className="grid gap-5 sm:grid-cols-3">
        <Field>
          <FieldLabel htmlFor="property-barangay">Barangay</FieldLabel>
          <Input
            id="property-barangay"
            className="h-10"
            placeholder="San Rafael"
            value={values.barangay}
            onChange={(event) => setField("barangay", event.target.value)}
          />
        </Field>
        <Field data-invalid={errors.city ? true : undefined}>
          <FieldLabel htmlFor="property-city">City</FieldLabel>
          <Input
            id="property-city"
            className="h-10"
            value={values.city}
            onChange={(event) => setField("city", event.target.value)}
            aria-invalid={errors.city ? true : undefined}
          />
          {errors.city && <FieldError>{errors.city}</FieldError>}
        </Field>
        <Field data-invalid={errors.province ? true : undefined}>
          <FieldLabel htmlFor="property-province">Province</FieldLabel>
          <Input
            id="property-province"
            className="h-10"
            value={values.province}
            onChange={(event) => setField("province", event.target.value)}
            aria-invalid={errors.province ? true : undefined}
          />
          {errors.province && <FieldError>{errors.province}</FieldError>}
        </Field>
      </div>

      <Field data-invalid={errors.notes ? true : undefined}>
        <FieldLabel htmlFor="property-notes">Notes</FieldLabel>
        <Textarea
          id="property-notes"
          placeholder="Association dues, parking slot, gate codes…"
          value={values.notes}
          onChange={(event) => setField("notes", event.target.value)}
          aria-invalid={errors.notes ? true : undefined}
        />
        {errors.notes && <FieldError>{errors.notes}</FieldError>}
      </Field>

      {!isOnline && <OfflineSaveNotice actionLabel="save the property" />}

      {submitError && (
        <Alert variant="destructive">
          <CircleAlertIcon aria-hidden />
          <AlertDescription>
            Couldn&apos;t save the property. {submitError}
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
