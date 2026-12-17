"use client";

import { type ChangeEvent, type FormEvent, useState } from "react";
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
import { formatCurrency } from "@/shared/lib/format";
import { getErrorMessage } from "@/shared/lib/getErrorMessage";
import { InputField } from "@/features/rentals/shared/components/InputField";
import {
  PESO,
  RENT_CURRENCY,
} from "@/features/rentals/shared/constants/rentCurrency";
import {
  ATTACHMENT_RULES,
  getFileProblem,
} from "@/features/rentals/attachments/utils/attachmentRules";
import { OfflineSaveNotice } from "@/features/core/pwa/components/OfflineSaveNotice";
import { useOnlineStatus } from "@/features/core/pwa/hooks/useOnlineStatus";
import type { ICharge, PaymentMethod } from "../types/payment";
import type {
  IPaymentFormValues,
  PaymentFormErrors,
} from "../types/paymentForm";
import { useRecordPayment } from "../hooks/useRecordPayment";
import {
  describeCharge,
  PAYMENT_METHOD_LABELS,
  PAYMENT_METHODS,
} from "../utils/paymentLabels";
import {
  getPaymentFormValues,
  validatePaymentForm,
} from "../utils/validatePaymentForm";
import { PersonName } from "@/features/rentals/shared/components/PersonName";

interface IRecordPaymentDialogProps {
  open: boolean;
  onClose: () => void;
  charge: ICharge | null;
}

interface IRecordPaymentFormProps {
  charge: ICharge;
  onClose: () => void;
}

export const RecordPaymentDialog = ({
  open,
  onClose,
  charge,
}: IRecordPaymentDialogProps) => {
  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
      <DialogContent className="max-h-[90dvh] gap-5 overflow-y-auto p-6 sm:max-w-md">
        {/* Mounted only while open, so the form starts fresh each time. */}
        {charge && <RecordPaymentForm charge={charge} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  );
};

const RecordPaymentForm = ({ charge, onClose }: IRecordPaymentFormProps) => {
  const { recordPayment, isRecordingPayment } = useRecordPayment();
  const isOnline = useOnlineStatus();
  const [values, setValues] = useState(() => getPaymentFormValues(charge));
  const [receipt, setReceipt] = useState<File | null>(null);
  const [errors, setErrors] = useState<PaymentFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);

  const setField = <K extends keyof IPaymentFormValues>(
    field: K,
    value: IPaymentFormValues[K],
  ) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const handleReceiptChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;
    const problem = file ? getFileProblem(file, "PAYMENT_RECEIPT") : null;
    setReceipt(problem ? null : file);
    setErrors((current) => ({ ...current, receipt: problem ?? undefined }));
    if (problem) event.target.value = "";
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);

    const result = validatePaymentForm(values, charge.balance);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    if (!isOnline) return;

    recordPayment(
      { chargeId: charge.id, payload: result.payload, receipt },
      {
        onSuccess: ({ receiptError }) => {
          if (receiptError) {
            toast.warning("Payment recorded, but the receipt didn't upload.", {
              description: `${getErrorMessage(receiptError)} Add it again from the payment's Receipts button.`,
            });
          } else {
            toast.success("Payment recorded");
          }
          onClose();
        },
        onError: (error) => setSubmitError(getErrorMessage(error)),
      },
    );
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      <DialogHeader>
        <DialogTitle className="font-display text-xl">
          Record a payment
        </DialogTitle>
        <DialogDescription>
          {describeCharge(charge)} ·{" "}
          <PersonName name={charge.booking.tenant.fullName} />.{" "}
          {formatCurrency(charge.balance, RENT_CURRENCY)} left to pay.
        </DialogDescription>
      </DialogHeader>

      <div className="grid gap-5 sm:grid-cols-2">
        <InputField
          id="payment-amount"
          label="Amount"
          inputMode="decimal"
          prefix={PESO}
          value={values.amount}
          error={errors.amount}
          onChange={(value) => setField("amount", value)}
        />
        <InputField
          id="payment-date"
          label="Paid on"
          type="date"
          value={values.paidOn}
          error={errors.paidOn}
          onChange={(value) => setField("paidOn", value)}
        />
      </div>

      <div className="grid gap-5 sm:grid-cols-2">
        <Field>
          <FieldLabel htmlFor="payment-method">Method</FieldLabel>
          <NativeSelect
            id="payment-method"
            className="w-full [&_select]:h-10"
            value={values.method}
            onChange={(event) =>
              setField("method", event.target.value as PaymentMethod)
            }
          >
            {PAYMENT_METHODS.map((method) => (
              <NativeSelectOption key={method} value={method}>
                {PAYMENT_METHOD_LABELS[method]}
              </NativeSelectOption>
            ))}
          </NativeSelect>
        </Field>
        <InputField
          id="payment-reference"
          label="Reference (optional)"
          placeholder="GCash ref no."
          value={values.reference}
          error={errors.reference}
          onChange={(value) => setField("reference", value)}
        />
      </div>

      <InputField
        id="payment-notes"
        label="Notes (optional)"
        value={values.notes}
        error={errors.notes}
        onChange={(value) => setField("notes", value)}
      />

      <Field data-invalid={errors.receipt ? true : undefined}>
        <FieldLabel htmlFor="payment-receipt">Receipt (optional)</FieldLabel>
        <Input
          id="payment-receipt"
          type="file"
          className="h-10"
          accept={ATTACHMENT_RULES.PAYMENT_RECEIPT.accept}
          onChange={handleReceiptChange}
          aria-invalid={errors.receipt ? true : undefined}
        />
        {errors.receipt ? (
          <FieldError>{errors.receipt}</FieldError>
        ) : (
          <FieldDescription>
            A screenshot or photo of the GCash, Maya or bank receipt.
          </FieldDescription>
        )}
      </Field>

      {!isOnline && <OfflineSaveNotice actionLabel="record the payment" />}

      {submitError && (
        <Alert variant="destructive">
          <CircleAlertIcon aria-hidden />
          <AlertDescription>
            Couldn&apos;t record the payment. {submitError}
          </AlertDescription>
        </Alert>
      )}

      <DialogFooter className="-mx-6 -mb-6 px-6">
        <DialogClose
          render={<Button variant="outline" className="h-10 px-4" />}
          disabled={isRecordingPayment}
        >
          Cancel
        </DialogClose>
        <Button
          type="submit"
          className="h-10 px-4"
          disabled={isRecordingPayment || !isOnline}
        >
          {isRecordingPayment && <Spinner aria-hidden />}
          {isRecordingPayment ? "Saving…" : "Record payment"}
        </Button>
      </DialogFooter>
    </form>
  );
};
