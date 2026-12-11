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
import { Spinner } from "@/shared/components/ui/spinner";
import { getErrorMessage } from "@/shared/lib/getErrorMessage";
import { InputField } from "@/features/rentals/shared/components/InputField";
import type { BookingKind } from "@/features/rentals/shared/types/booking";
import { PESO } from "@/features/rentals/shared/constants/rentCurrency";
import { OfflineSaveNotice } from "@/features/core/pwa/components/OfflineSaveNotice";
import { useOnlineStatus } from "@/features/core/pwa/hooks/useOnlineStatus";
import type { ChargeParent, ICharge } from "../types/payment";
import type { ChargeFormErrors, IChargeFormValues } from "../types/paymentForm";
import { useCreateCharge } from "../hooks/useCreateCharge";
import { useUpdateCharge } from "../hooks/useUpdateCharge";
import {
  getChargeFormValues,
  validateChargeForm,
} from "../utils/validateChargeForm";

interface IChargeFormDialogProps {
  open: boolean;
  onClose: () => void;
  // The lease or stay a new bill is for.
  parent: ChargeParent;
  // Edits this bill; adds a new one when left out.
  charge?: ICharge;
}

interface IChargeFormProps extends Omit<
  IChargeFormDialogProps,
  "open" | "onClose"
> {
  onClose: () => void;
}

interface IChargeFormText {
  description: string;
  placeholder: string;
  example: string;
}

// Tenants are billed for things around the rent; guests for what they used
// or broke during their stay.
const CHARGE_FORM_TEXT: Record<BookingKind, IChargeFormText> = {
  LEASE: {
    description:
      "A bill the tenant pays besides rent: electricity, water, association dues, repairs.",
    placeholder: "Electricity, March",
    example: "Electricity for March",
  },
  STAY: {
    description:
      "Something the guest used besides the stay: drinks, snacks, laundry, damage.",
    placeholder: "Minibar drinks",
    example: "Minibar drinks",
  },
};

function getSubmitLabel(isSaving: boolean, isEditing: boolean) {
  if (isSaving) return "Saving…";
  return isEditing ? "Save changes" : "Add charge";
}

export const ChargeFormDialog = ({
  open,
  onClose,
  ...formProps
}: IChargeFormDialogProps) => {
  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
      <DialogContent className="max-h-[90dvh] gap-5 overflow-y-auto p-6 sm:max-w-md">
        {/* Mounted only while open, so the form starts fresh each time. */}
        <ChargeForm {...formProps} onClose={onClose} />
      </DialogContent>
    </Dialog>
  );
};

const ChargeForm = ({ parent, charge, onClose }: IChargeFormProps) => {
  const { createCharge, isCreatingCharge } = useCreateCharge();
  const { updateCharge, isUpdatingCharge } = useUpdateCharge();
  const isOnline = useOnlineStatus();
  const [values, setValues] = useState(() => getChargeFormValues(charge));
  const [errors, setErrors] = useState<ChargeFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  const isEditing = charge !== undefined;
  const text = CHARGE_FORM_TEXT["stayId" in parent ? "STAY" : "LEASE"];
  const isSaving = isCreatingCharge || isUpdatingCharge;

  const setField = (field: keyof IChargeFormValues, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);

    const result = validateChargeForm(values, text.example);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    if (!isOnline) return;

    const callbacks = {
      onSuccess: (saved: ICharge) => {
        toast.success(isEditing ? "Charge updated" : "Charge added", {
          description: saved.description ?? undefined,
        });
        onClose();
      },
      onError: (error: Error) => setSubmitError(getErrorMessage(error)),
    };

    if (isEditing) {
      updateCharge({ id: charge.id, payload: result.payload }, callbacks);
    } else {
      createCharge({ ...parent, ...result.payload }, callbacks);
    }
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      <DialogHeader>
        <DialogTitle className="font-display text-xl">
          {isEditing ? "Edit charge" : "Add a charge"}
        </DialogTitle>
        <DialogDescription>{text.description}</DialogDescription>
      </DialogHeader>

      <InputField
        id="charge-description"
        label="What it's for"
        placeholder={text.placeholder}
        value={values.description}
        error={errors.description}
        onChange={(value) => setField("description", value)}
      />

      <div className="grid gap-5 sm:grid-cols-2">
        <InputField
          id="charge-amount"
          label="Amount"
          inputMode="decimal"
          prefix={PESO}
          value={values.amount}
          error={errors.amount}
          onChange={(value) => setField("amount", value)}
        />
        <InputField
          id="charge-due-date"
          label="Due on"
          type="date"
          value={values.dueDate}
          error={errors.dueDate}
          onChange={(value) => setField("dueDate", value)}
        />
      </div>

      {!isOnline && <OfflineSaveNotice actionLabel="save the charge" />}

      {submitError && (
        <Alert variant="destructive">
          <CircleAlertIcon aria-hidden />
          <AlertDescription>
            Couldn&apos;t save the charge. {submitError}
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
