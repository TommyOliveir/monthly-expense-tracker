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
import { PESO } from "@/features/rentals/shared/constants/rentCurrency";
import { OfflineSaveNotice } from "@/features/core/pwa/components/OfflineSaveNotice";
import { useOnlineStatus } from "@/features/core/pwa/hooks/useOnlineStatus";
import type { IMaintenanceRequest } from "../types/maintenance";
import type { BillFormErrors, IBillFormValues } from "../types/maintenanceForm";
import { useBillMaintenanceRequest } from "../hooks/useBillMaintenanceRequest";
import { getBillFormValues, validateBillForm } from "../utils/validateBillForm";

interface IBillTenantDialogProps {
  open: boolean;
  onClose: () => void;
  request: IMaintenanceRequest | null;
}

interface IBillTenantFormProps {
  request: IMaintenanceRequest;
  onClose: () => void;
}

export const BillTenantDialog = ({
  open,
  onClose,
  request,
}: IBillTenantDialogProps) => {
  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
      <DialogContent className="max-h-[90dvh] gap-5 overflow-y-auto p-6 sm:max-w-md">
        {/* Mounted only while open, so the form starts fresh each time. */}
        {request && <BillTenantForm request={request} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  );
};

const BillTenantForm = ({ request, onClose }: IBillTenantFormProps) => {
  const { billRequest, isBillingRequest } = useBillMaintenanceRequest();
  const isOnline = useOnlineStatus();
  const [values, setValues] = useState(() => getBillFormValues(request));
  const [errors, setErrors] = useState<BillFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const tenantName = request.tenant?.fullName ?? "the tenant";

  const setField = (field: keyof IBillFormValues, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);

    const result = validateBillForm(values);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    if (!isOnline) return;

    billRequest(
      { id: request.id, payload: result.payload },
      {
        onSuccess: () => {
          toast.success(`Billed to ${tenantName}`, {
            description: "It's on their charges and the payments page.",
          });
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
          Bill {tenantName}
        </DialogTitle>
        <DialogDescription>
          Adds a charge to the lease or stay they had when they reported it. A
          repair can be billed once.
        </DialogDescription>
      </DialogHeader>

      <InputField
        id="bill-description"
        label="What it's for"
        value={values.description}
        error={errors.description}
        onChange={(value) => setField("description", value)}
      />

      <div className="grid gap-5 sm:grid-cols-2">
        <InputField
          id="bill-amount"
          label="Amount"
          inputMode="decimal"
          prefix={PESO}
          value={values.amount}
          error={errors.amount}
          onChange={(value) => setField("amount", value)}
        />
        <InputField
          id="bill-due-date"
          label="Due on"
          type="date"
          value={values.dueDate}
          error={errors.dueDate}
          onChange={(value) => setField("dueDate", value)}
        />
      </div>

      {!isOnline && <OfflineSaveNotice actionLabel="bill the tenant" />}

      {submitError && (
        <Alert variant="destructive">
          <CircleAlertIcon aria-hidden />
          <AlertDescription>
            Couldn&apos;t bill the tenant. {submitError}
          </AlertDescription>
        </Alert>
      )}

      <DialogFooter className="-mx-6 -mb-6 px-6">
        <DialogClose
          render={<Button variant="outline" className="h-10 px-4" />}
          disabled={isBillingRequest}
        >
          Cancel
        </DialogClose>
        <Button
          type="submit"
          className="h-10 px-4"
          disabled={isBillingRequest || !isOnline}
        >
          {isBillingRequest && <Spinner aria-hidden />}
          {isBillingRequest ? "Billing…" : "Add charge"}
        </Button>
      </DialogFooter>
    </form>
  );
};
