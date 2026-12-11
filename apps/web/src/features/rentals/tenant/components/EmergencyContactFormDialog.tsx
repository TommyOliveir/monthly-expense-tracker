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
import { Spinner } from "@/shared/components/ui/spinner";
import { getErrorMessage } from "@/shared/lib/getErrorMessage";
import { OfflineSaveNotice } from "@/features/core/pwa/components/OfflineSaveNotice";
import { useOnlineStatus } from "@/features/core/pwa/hooks/useOnlineStatus";
import type { IEmergencyContact } from "../types/tenant";
import type {
  EmergencyContactFormErrors,
  IEmergencyContactFormValues,
} from "../types/tenantForm";
import { useCreateEmergencyContact } from "../hooks/useCreateEmergencyContact";
import { useUpdateEmergencyContact } from "../hooks/useUpdateEmergencyContact";
import {
  getEmergencyContactFormValues,
  validateEmergencyContactForm,
} from "../utils/validateTenantForm";

interface IEmergencyContactFormDialogProps {
  open: boolean;
  onClose: () => void;
  tenantId: string;
  // Edits this contact; adds a new one when left out.
  contact?: IEmergencyContact;
}

interface IEmergencyContactFormProps extends Omit<
  IEmergencyContactFormDialogProps,
  "open" | "onClose"
> {
  onClose: () => void;
}

function getSubmitLabel(isSaving: boolean, isEditing: boolean) {
  if (isSaving) return "Saving…";
  return isEditing ? "Save changes" : "Add contact";
}

export const EmergencyContactFormDialog = ({
  open,
  onClose,
  ...formProps
}: IEmergencyContactFormDialogProps) => {
  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
      <DialogContent className="max-h-[90dvh] gap-5 overflow-y-auto p-6 sm:max-w-md">
        {/* Mounted only while open, so the form starts fresh each time. */}
        <EmergencyContactForm {...formProps} onClose={onClose} />
      </DialogContent>
    </Dialog>
  );
};

const EmergencyContactForm = ({
  tenantId,
  contact,
  onClose,
}: IEmergencyContactFormProps) => {
  const { createEmergencyContact, isCreatingContact } =
    useCreateEmergencyContact();
  const { updateEmergencyContact, isUpdatingContact } =
    useUpdateEmergencyContact();
  const isOnline = useOnlineStatus();
  const [values, setValues] = useState(() =>
    getEmergencyContactFormValues(contact),
  );
  const [errors, setErrors] = useState<EmergencyContactFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  const isEditing = contact !== undefined;
  const isSaving = isCreatingContact || isUpdatingContact;

  const setField = (
    field: keyof IEmergencyContactFormValues,
    value: string,
  ) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);

    const result = validateEmergencyContactForm(values);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    if (!isOnline) return;

    const callbacks = {
      onSuccess: (saved: IEmergencyContact) => {
        toast.success(isEditing ? "Contact updated" : "Contact added", {
          description: saved.name,
        });
        onClose();
      },
      onError: (error: Error) => setSubmitError(getErrorMessage(error)),
    };

    if (isEditing) {
      updateEmergencyContact(
        { id: contact.id, tenantId, payload: result.payload },
        callbacks,
      );
    } else {
      createEmergencyContact({ tenantId, payload: result.payload }, callbacks);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      <DialogHeader>
        <DialogTitle className="font-display text-xl">
          {isEditing ? "Edit emergency contact" : "Add an emergency contact"}
        </DialogTitle>
        <DialogDescription>
          Who to call if something happens to the tenant.
        </DialogDescription>
      </DialogHeader>

      <Field data-invalid={errors.name ? true : undefined}>
        <FieldLabel htmlFor="contact-name">Name</FieldLabel>
        <Input
          id="contact-name"
          className="h-10"
          autoFocus
          autoComplete="off"
          value={values.name}
          onChange={(event) => setField("name", event.target.value)}
          aria-invalid={errors.name ? true : undefined}
        />
        {errors.name && <FieldError>{errors.name}</FieldError>}
      </Field>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field data-invalid={errors.relationship ? true : undefined}>
          <FieldLabel htmlFor="contact-relationship">Relationship</FieldLabel>
          <Input
            id="contact-relationship"
            className="h-10"
            placeholder="Mother"
            value={values.relationship}
            onChange={(event) => setField("relationship", event.target.value)}
            aria-invalid={errors.relationship ? true : undefined}
          />
          {errors.relationship && (
            <FieldError>{errors.relationship}</FieldError>
          )}
        </Field>
        <Field data-invalid={errors.phone ? true : undefined}>
          <FieldLabel htmlFor="contact-phone">Phone</FieldLabel>
          <Input
            id="contact-phone"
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
      </div>

      {!isOnline && <OfflineSaveNotice actionLabel="save the contact" />}

      {submitError && (
        <Alert variant="destructive">
          <CircleAlertIcon aria-hidden />
          <AlertDescription>
            Couldn&apos;t save the contact. {submitError}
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
