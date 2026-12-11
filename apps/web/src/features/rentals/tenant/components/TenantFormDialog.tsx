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
import {
  Field,
  FieldDescription,
  FieldError,
  FieldLabel,
} from "@/shared/components/ui/field";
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
import type { TenantType } from "@/features/rentals/shared/types/booking";
import type { GovIdType, ITenant } from "../types/tenant";
import type { ITenantFormValues, TenantFormErrors } from "../types/tenantForm";
import { useCreateTenant } from "../hooks/useCreateTenant";
import { useUpdateTenant } from "../hooks/useUpdateTenant";
import {
  GOV_ID_TYPE_LABELS,
  GOV_ID_TYPES,
  TENANT_TYPE_TEXT,
} from "../utils/tenantLabels";
import {
  getTenantFormValues,
  validateTenantForm,
} from "../utils/validateTenantForm";

interface ITenantFormDialogProps {
  open: boolean;
  onClose: () => void;
  // A tenant or a guest; an edited one keeps its own type.
  type: TenantType;
  // Edits this tenant or guest; adds a new one when left out.
  tenant?: ITenant;
  onSaved?: (tenant: ITenant) => void;
}

interface ITenantFormProps extends Omit<
  ITenantFormDialogProps,
  "open" | "onClose"
> {
  onClose: () => void;
}

function getSubmitLabel(
  isSaving: boolean,
  isEditing: boolean,
  singular: string,
) {
  if (isSaving) return "Saving…";
  return isEditing ? "Save changes" : `Add ${singular}`;
}

function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

export const TenantFormDialog = ({
  open,
  onClose,
  ...formProps
}: ITenantFormDialogProps) => {
  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
      <DialogContent className="max-h-[90dvh] gap-5 overflow-y-auto p-6 sm:max-w-lg">
        {/* Mounted only while open, so the form starts fresh each time. */}
        <TenantForm {...formProps} onClose={onClose} />
      </DialogContent>
    </Dialog>
  );
};

const TenantForm = ({ type, tenant, onSaved, onClose }: ITenantFormProps) => {
  const { createTenant, isCreatingTenant } = useCreateTenant();
  const { updateTenant, isUpdatingTenant } = useUpdateTenant();
  const isOnline = useOnlineStatus();
  const [values, setValues] = useState(() => getTenantFormValues(tenant));
  const [errors, setErrors] = useState<TenantFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  const isEditing = tenant !== undefined;
  const isSaving = isCreatingTenant || isUpdatingTenant;
  const { singular, formDescription } = TENANT_TYPE_TEXT[tenant?.type ?? type];

  const setField = <K extends keyof ITenantFormValues>(
    field: K,
    value: ITenantFormValues[K],
  ) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);

    const result = validateTenantForm(values);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    if (!isOnline) return;

    const callbacks = {
      onSuccess: (saved: ITenant) => {
        toast.success(
          `${capitalize(singular)} ${isEditing ? "updated" : "added"}`,
          {
            description: saved.fullName,
          },
        );
        onSaved?.(saved);
        onClose();
      },
      onError: (error: Error) => setSubmitError(getErrorMessage(error)),
    };

    if (isEditing) {
      updateTenant({ id: tenant.id, payload: result.payload }, callbacks);
    } else {
      createTenant({ ...result.payload, type }, callbacks);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      <DialogHeader>
        <DialogTitle className="font-display text-xl">
          {isEditing ? `Edit ${singular}` : `Add a ${singular}`}
        </DialogTitle>
        {!isEditing && <DialogDescription>{formDescription}</DialogDescription>}
      </DialogHeader>

      <Field data-invalid={errors.fullName ? true : undefined}>
        <FieldLabel htmlFor="tenant-name">Full name</FieldLabel>
        <Input
          id="tenant-name"
          className="h-10"
          autoFocus
          autoComplete="off"
          placeholder="Maria Dela Cruz"
          value={values.fullName}
          onChange={(event) => setField("fullName", event.target.value)}
          aria-invalid={errors.fullName ? true : undefined}
        />
        {errors.fullName && <FieldError>{errors.fullName}</FieldError>}
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field data-invalid={errors.phone ? true : undefined}>
          <FieldLabel htmlFor="tenant-phone">Phone</FieldLabel>
          <Input
            id="tenant-phone"
            className="h-10"
            type="tel"
            inputMode="tel"
            autoComplete="off"
            placeholder="0917 123 4567"
            value={values.phone}
            onChange={(event) => setField("phone", event.target.value)}
            aria-invalid={errors.phone ? true : undefined}
          />
          {errors.phone && <FieldError>{errors.phone}</FieldError>}
        </Field>
        <Field data-invalid={errors.email ? true : undefined}>
          <FieldLabel htmlFor="tenant-email">Email (optional)</FieldLabel>
          <Input
            id="tenant-email"
            className="h-10"
            type="email"
            inputMode="email"
            autoComplete="off"
            value={values.email}
            onChange={(event) => setField("email", event.target.value)}
            aria-invalid={errors.email ? true : undefined}
          />
          {errors.email && <FieldError>{errors.email}</FieldError>}
        </Field>
      </div>

      <div className="grid gap-5 sm:grid-cols-[1fr_8rem]">
        <Field data-invalid={errors.govIdType ? true : undefined}>
          <FieldLabel htmlFor="tenant-id-type">Government ID</FieldLabel>
          <NativeSelect
            id="tenant-id-type"
            className="w-full [&_select]:h-10"
            value={values.govIdType}
            onChange={(event) =>
              setField("govIdType", event.target.value as GovIdType | "")
            }
            aria-invalid={errors.govIdType ? true : undefined}
          >
            <NativeSelectOption value="">None on file</NativeSelectOption>
            {GOV_ID_TYPES.map((type) => (
              <NativeSelectOption key={type} value={type}>
                {GOV_ID_TYPE_LABELS[type]}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          {errors.govIdType && <FieldError>{errors.govIdType}</FieldError>}
        </Field>
        <Field data-invalid={errors.govIdLast4 ? true : undefined}>
          <FieldLabel htmlFor="tenant-id-last4">Last 4</FieldLabel>
          <Input
            id="tenant-id-last4"
            className="h-10 font-mono uppercase"
            maxLength={4}
            autoComplete="off"
            placeholder="567A"
            value={values.govIdLast4}
            onChange={(event) => setField("govIdLast4", event.target.value)}
            aria-invalid={errors.govIdLast4 ? true : undefined}
          />
          {errors.govIdLast4 && <FieldError>{errors.govIdLast4}</FieldError>}
        </Field>
      </div>
      <FieldDescription className="-mt-3">
        Only the last 4 characters are saved, to protect their data. Keep a
        photo of the ID in the lease documents if you need it.
      </FieldDescription>

      <Field data-invalid={errors.notes ? true : undefined}>
        <FieldLabel htmlFor="tenant-notes">Notes</FieldLabel>
        <Textarea
          id="tenant-notes"
          placeholder="Workplace, vehicle plate, pets…"
          value={values.notes}
          onChange={(event) => setField("notes", event.target.value)}
          aria-invalid={errors.notes ? true : undefined}
        />
        {errors.notes && <FieldError>{errors.notes}</FieldError>}
      </Field>

      {!isOnline && <OfflineSaveNotice actionLabel={`save the ${singular}`} />}

      {submitError && (
        <Alert variant="destructive">
          <CircleAlertIcon aria-hidden />
          <AlertDescription>
            Couldn&apos;t save the {singular}. {submitError}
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
          {getSubmitLabel(isSaving, isEditing, singular)}
        </Button>
      </DialogFooter>
    </form>
  );
};
