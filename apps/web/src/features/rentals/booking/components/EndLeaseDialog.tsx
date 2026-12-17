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
import {
  getManilaToday,
  isCalendarDate,
  toDateInput,
} from "@/shared/lib/calendarDate";
import { InputField } from "@/features/rentals/shared/components/InputField";
import type { ILeaseWithUnit } from "../types/booking";
import { useEndLease } from "../hooks/useEndLease";
import { UnitName } from "@/features/rentals/shared/components/UnitName";

interface IEndLeaseDialogProps {
  open: boolean;
  onClose: () => void;
  lease: ILeaseWithUnit | null;
}

interface IEndLeaseFormProps {
  lease: ILeaseWithUnit;
  onClose: () => void;
}

// Today, unless the lease ends earlier or hasn't started yet.
function getDefaultLastDay(lease: ILeaseWithUnit) {
  const today = getManilaToday();
  const start = toDateInput(lease.startDate);
  const end = lease.endDate ? toDateInput(lease.endDate) : null;
  if (end && end < today) return end;
  return start > today ? start : today;
}

function validateLastDay(lastDay: string, lease: ILeaseWithUnit) {
  if (!isCalendarDate(lastDay)) return "Enter a valid date.";
  if (lastDay < toDateInput(lease.startDate)) {
    return "That's before the lease starts.";
  }
  if (lease.endDate && lastDay > toDateInput(lease.endDate)) {
    return "That's after the end date. Edit the lease to extend it.";
  }
  return null;
}

export const EndLeaseDialog = ({
  open,
  onClose,
  lease,
}: IEndLeaseDialogProps) => {
  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
      <DialogContent className="gap-5 p-6 sm:max-w-md">
        {lease && <EndLeaseForm lease={lease} onClose={onClose} />}
      </DialogContent>
    </Dialog>
  );
};

const EndLeaseForm = ({ lease, onClose }: IEndLeaseFormProps) => {
  const { endLease, isEndingLease } = useEndLease();
  const [lastDay, setLastDay] = useState(() => getDefaultLastDay(lease));
  const [error, setError] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);
    const problem = validateLastDay(lastDay, lease);
    if (problem) {
      setError(problem);
      return;
    }
    endLease(
      { id: lease.id, payload: { endedOn: lastDay } },
      {
        onSuccess: () => {
          toast.success("Lease ended");
          onClose();
        },
        onError: (mutationError) =>
          setSubmitError(getErrorMessage(mutationError)),
      },
    );
  };

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
      <DialogHeader>
        <DialogTitle className="font-display text-xl">End lease</DialogTitle>
        <DialogDescription>
          <UnitName
            label={lease.unit.label}
            propertyName={lease.unit.property.name}
          />
          . The unit is free from the day after.
        </DialogDescription>
      </DialogHeader>

      <InputField
        id="lease-last-day"
        label="Tenant's last day"
        type="date"
        value={lastDay}
        error={error ?? undefined}
        onChange={(value) => {
          setLastDay(value);
          setError(null);
        }}
      />

      {submitError && (
        <Alert variant="destructive">
          <CircleAlertIcon aria-hidden />
          <AlertDescription>
            Couldn&apos;t end the lease. {submitError}
          </AlertDescription>
        </Alert>
      )}

      <DialogFooter className="-mx-6 -mb-6 px-6">
        <DialogClose
          render={<Button variant="outline" className="h-10 px-4" />}
          disabled={isEndingLease}
        >
          Cancel
        </DialogClose>
        <Button type="submit" className="h-10 px-4" disabled={isEndingLease}>
          {isEndingLease && <Spinner aria-hidden />}
          {isEndingLease ? "Ending…" : "End lease"}
        </Button>
      </DialogFooter>
    </form>
  );
};
