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
import { getErrorMessage } from "@/shared/lib/getErrorMessage";
import { InputField } from "@/features/rentals/shared/components/InputField";
import { OfflineSaveNotice } from "@/features/core/pwa/components/OfflineSaveNotice";
import { useOnlineStatus } from "@/features/core/pwa/hooks/useOnlineStatus";
import type {
  IMaintenancePerson,
  MaintenanceTrade,
} from "../types/maintenance";
import type {
  IPersonFormValues,
  PersonFormErrors,
} from "../types/maintenanceForm";
import { useCreateMaintenancePerson } from "../hooks/useCreateMaintenancePerson";
import { useUpdateMaintenancePerson } from "../hooks/useUpdateMaintenancePerson";
import { MAINTENANCE_TRADES, TRADE_LABELS } from "../utils/maintenanceLabels";
import {
  getPersonFormValues,
  validatePersonForm,
} from "../utils/validatePersonForm";

interface IPersonFormDialogProps {
  open: boolean;
  onClose: () => void;
  // Edits this person; adds a new one when left out.
  person?: IMaintenancePerson;
  // Gets the saved person, e.g. to assign a contact added from a repair.
  onSaved?: (person: IMaintenancePerson) => void;
}

interface IPersonFormProps extends Omit<
  IPersonFormDialogProps,
  "open" | "onClose"
> {
  onClose: () => void;
}

function getSubmitLabel(isSaving: boolean, isEditing: boolean) {
  if (isSaving) return "Saving…";
  return isEditing ? "Save changes" : "Add person";
}

export const PersonFormDialog = ({
  open,
  onClose,
  ...formProps
}: IPersonFormDialogProps) => {
  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
      <DialogContent className="max-h-[90dvh] gap-5 overflow-y-auto p-6 sm:max-w-md">
        {/* Mounted only while open, so the form starts fresh each time. */}
        <PersonForm {...formProps} onClose={onClose} />
      </DialogContent>
    </Dialog>
  );
};

const PersonForm = ({ person, onSaved, onClose }: IPersonFormProps) => {
  const { createPerson, isCreatingPerson } = useCreateMaintenancePerson();
  const { updatePerson, isUpdatingPerson } = useUpdateMaintenancePerson();
  const isOnline = useOnlineStatus();
  const [values, setValues] = useState(() => getPersonFormValues(person));
  const [errors, setErrors] = useState<PersonFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  const isEditing = person !== undefined;
  const isSaving = isCreatingPerson || isUpdatingPerson;

  const setField = <K extends keyof IPersonFormValues>(
    field: K,
    value: IPersonFormValues[K],
  ) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);

    const result = validatePersonForm(values);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    if (!isOnline) return;

    const callbacks = {
      onSuccess: (saved: IMaintenancePerson) => {
        toast.success(isEditing ? "Contact updated" : "Contact added", {
          description: saved.name,
        });
        onSaved?.(saved);
        onClose();
      },
      onError: (error: Error) => setSubmitError(getErrorMessage(error)),
    };

    if (isEditing) {
      updatePerson({ id: person.id, payload: result.payload }, callbacks);
    } else {
      createPerson(result.payload, callbacks);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      <DialogHeader>
        <DialogTitle className="font-display text-xl">
          {isEditing ? "Edit contact" : "Add a repair contact"}
        </DialogTitle>
        <DialogDescription>
          A plumber, electrician or handyman you call for repairs.
        </DialogDescription>
      </DialogHeader>

      <InputField
        id="person-name"
        label="Name"
        value={values.name}
        error={errors.name}
        onChange={(value) => setField("name", value)}
      />

      <div className="grid gap-5 sm:grid-cols-2">
        <InputField
          id="person-phone"
          label="Phone"
          inputMode="tel"
          placeholder="0917 123 4567"
          value={values.phone}
          error={errors.phone}
          onChange={(value) => setField("phone", value)}
        />
        <Field>
          <FieldLabel htmlFor="person-trade">Trade</FieldLabel>
          <NativeSelect
            id="person-trade"
            className="w-full [&_select]:h-10"
            value={values.trade}
            onChange={(event) =>
              setField("trade", event.target.value as MaintenanceTrade)
            }
          >
            {MAINTENANCE_TRADES.map((trade) => (
              <NativeSelectOption key={trade} value={trade}>
                {TRADE_LABELS[trade]}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
      </div>

      <Field data-invalid={errors.notes ? true : undefined}>
        <FieldLabel htmlFor="person-notes">Notes</FieldLabel>
        <Textarea
          id="person-notes"
          placeholder="Rates, days off, who referred them…"
          value={values.notes}
          onChange={(event) => setField("notes", event.target.value)}
          aria-invalid={errors.notes ? true : undefined}
        />
        {errors.notes && <FieldError>{errors.notes}</FieldError>}
      </Field>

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
