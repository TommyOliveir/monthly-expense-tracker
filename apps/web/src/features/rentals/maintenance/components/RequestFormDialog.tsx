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
import {
  NativeSelect,
  NativeSelectOptGroup,
  NativeSelectOption,
} from "@/shared/components/ui/native-select";
import { Spinner } from "@/shared/components/ui/spinner";
import { Textarea } from "@/shared/components/ui/textarea";
import { getErrorMessage } from "@/shared/lib/getErrorMessage";
import { InputField } from "@/features/rentals/shared/components/InputField";
import { PESO } from "@/features/rentals/shared/constants/rentCurrency";
import { UnitSelect } from "@/features/rentals/property/components/UnitSelect";
import { OfflineSaveNotice } from "@/features/core/pwa/components/OfflineSaveNotice";
import { useOnlineStatus } from "@/features/core/pwa/hooks/useOnlineStatus";
import { useTenants } from "@/features/rentals/tenant/hooks/useTenants";
import type {
  IMaintenancePerson,
  IMaintenanceRequest,
  MaintenancePriority,
} from "../types/maintenance";
import type {
  IRequestFormValues,
  RequestFormErrors,
} from "../types/maintenanceForm";
import { useCreateMaintenanceRequest } from "../hooks/useCreateMaintenanceRequest";
import { useMaintenancePeople } from "../hooks/useMaintenancePeople";
import { PersonFormDialog } from "./PersonFormDialog";
import { useUpdateMaintenanceRequest } from "../hooks/useUpdateMaintenanceRequest";
import {
  MAINTENANCE_PRIORITIES,
  PRIORITY_LABELS,
  TRADE_LABELS,
} from "../utils/maintenanceLabels";
import {
  getRequestFormValues,
  validateRequestForm,
} from "../utils/validateRequestForm";
import type { TenantType } from "@/features/rentals/shared/types/booking";
import { UnitName } from "@/features/rentals/shared/components/UnitName";

// Repairs can be reported by tenants and guests alike.
const REPORTER_GROUPS: { type: TenantType; label: string }[] = [
  { type: "TENANT", label: "Tenants" },
  { type: "GUEST", label: "Guests" },
];
interface IRequestFormDialogProps {
  open: boolean;
  onClose: () => void;
  // Edits this request; reports a new one when left out.
  request?: IMaintenanceRequest;
  // The unit a new request starts on.
  unitId?: string;
}

interface IRequestFormProps extends Omit<
  IRequestFormDialogProps,
  "open" | "onClose"
> {
  onClose: () => void;
}

function getSubmitLabel(isSaving: boolean, isEditing: boolean) {
  if (isSaving) return "Saving…";
  return isEditing ? "Save changes" : "Add request";
}

export const RequestFormDialog = ({
  open,
  onClose,
  ...formProps
}: IRequestFormDialogProps) => {
  return (
    <Dialog open={open} onOpenChange={(nextOpen) => !nextOpen && onClose()}>
      <DialogContent className="max-h-[90dvh] gap-5 overflow-y-auto p-6 sm:max-w-lg">
        {/* Mounted only while open, so the form starts fresh each time. */}
        <RequestForm {...formProps} onClose={onClose} />
      </DialogContent>
    </Dialog>
  );
};

const RequestForm = ({ request, unitId, onClose }: IRequestFormProps) => {
  const { createRequest, isCreatingRequest } = useCreateMaintenanceRequest();
  const { updateRequest, isUpdatingRequest } = useUpdateMaintenanceRequest();
  const { people, isPeopleLoading } = useMaintenancePeople();
  const { tenants, isTenantsLoading } = useTenants();
  const isOnline = useOnlineStatus();
  const [values, setValues] = useState(() =>
    getRequestFormValues(request, unitId),
  );
  const [errors, setErrors] = useState<RequestFormErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isAddingContact, setIsAddingContact] = useState(false);

  const isEditing = request !== undefined;
  const isSaving = isCreatingRequest || isUpdatingRequest;
  // Inactive people take no new work, but stay on requests they already have.
  const assignable = people.filter(
    (person) => person.isActive || person.id === values.assigneeId,
  );
  const showsNoContactsNote = !isPeopleLoading && assignable.length === 0;

  const setField = <K extends keyof IRequestFormValues>(
    field: K,
    value: IRequestFormValues[K],
  ) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const handleContactAdded = (person: IMaintenancePerson) =>
    setField("assigneeId", person.id);

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);

    const result = validateRequestForm(values);
    if (!result.ok) {
      setErrors(result.errors);
      return;
    }
    if (!isOnline) return;

    const callbacks = {
      onSuccess: (saved: IMaintenanceRequest) => {
        toast.success(isEditing ? "Request updated" : "Request added", {
          description: `${saved.title} · Unit ${saved.unit.label}`,
        });
        onClose();
      },
      onError: (error: Error) => setSubmitError(getErrorMessage(error)),
    };

    if (isEditing) {
      updateRequest({ id: request.id, payload: result.payload }, callbacks);
    } else {
      createRequest({ ...result.payload, unitId: result.unitId }, callbacks);
    }
  };

  return (
    <>
      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">
            {isEditing ? "Edit request" : "Report a repair"}
          </DialogTitle>
          <DialogDescription>
            What needs fixing, who&apos;s on it, and what it cost.
          </DialogDescription>
        </DialogHeader>

        {isEditing ? (
          <p className="text-sm">
            <span className="text-muted-foreground">Unit: </span>
            <UnitName
              label={request.unit.label}
              propertyName={request.unit.property.name}
            />
          </p>
        ) : (
          <Field data-invalid={errors.unitId ? true : undefined}>
            <FieldLabel htmlFor="request-unit">Unit</FieldLabel>
            <UnitSelect
              id="request-unit"
              value={values.unitId}
              invalid={Boolean(errors.unitId)}
              onChange={(unit) => setField("unitId", unit?.id ?? "")}
            />
            {errors.unitId && <FieldError>{errors.unitId}</FieldError>}
          </Field>
        )}

        <InputField
          id="request-title"
          label="What needs fixing"
          placeholder="Leaking sink"
          value={values.title}
          error={errors.title}
          onChange={(value) => setField("title", value)}
        />

        <Field data-invalid={errors.description ? true : undefined}>
          <FieldLabel htmlFor="request-description">Details</FieldLabel>
          <Textarea
            id="request-description"
            placeholder="Where it is, when it started…"
            value={values.description}
            onChange={(event) => setField("description", event.target.value)}
            aria-invalid={errors.description ? true : undefined}
          />
          {errors.description && <FieldError>{errors.description}</FieldError>}
        </Field>

        <div className="grid gap-5 sm:grid-cols-2">
          <Field>
            <FieldLabel htmlFor="request-priority">Priority</FieldLabel>
            <NativeSelect
              id="request-priority"
              className="w-full [&_select]:h-10"
              value={values.priority}
              onChange={(event) =>
                setField("priority", event.target.value as MaintenancePriority)
              }
            >
              {MAINTENANCE_PRIORITIES.map((priority) => (
                <NativeSelectOption key={priority} value={priority}>
                  {PRIORITY_LABELS[priority]}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          </Field>
          <Field>
            <FieldLabel htmlFor="request-tenant">Reported by</FieldLabel>
            <NativeSelect
              id="request-tenant"
              className="w-full [&_select]:h-10"
              value={values.tenantId}
              disabled={isTenantsLoading}
              onChange={(event) => setField("tenantId", event.target.value)}
            >
              <NativeSelectOption value="">
                Not a tenant or guest
              </NativeSelectOption>
              {REPORTER_GROUPS.map(({ type, label }) => {
                const people = tenants.filter((tenant) => tenant.type === type);
                if (people.length === 0) return null;
                return (
                  <NativeSelectOptGroup key={type} label={label}>
                    {people.map((tenant) => (
                      <NativeSelectOption key={tenant.id} value={tenant.id}>
                        {tenant.fullName}
                      </NativeSelectOption>
                    ))}
                  </NativeSelectOptGroup>
                );
              })}
            </NativeSelect>
          </Field>
        </div>

        <div className="grid gap-5 sm:grid-cols-2">
          <InputField
            id="request-reported-on"
            label="Reported on"
            type="date"
            value={values.reportedOn}
            error={errors.reportedOn}
            onChange={(value) => setField("reportedOn", value)}
          />
          <InputField
            id="request-scheduled-on"
            label="Scheduled for"
            type="date"
            value={values.scheduledOn}
            error={errors.scheduledOn}
            onChange={(value) => setField("scheduledOn", value)}
          />
        </div>

        <Field>
          <FieldLabel htmlFor="request-assignee">Assigned to</FieldLabel>
          <NativeSelect
            id="request-assignee"
            className="w-full [&_select]:h-10"
            value={values.assigneeId}
            disabled={isPeopleLoading}
            aria-describedby={
              showsNoContactsNote ? "request-assignee-note" : undefined
            }
            onChange={(event) => setField("assigneeId", event.target.value)}
          >
            <NativeSelectOption value="">Nobody yet</NativeSelectOption>
            {assignable.map((person) => (
              <NativeSelectOption key={person.id} value={person.id}>
                {person.name} · {TRADE_LABELS[person.trade]}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          {showsNoContactsNote && (
            <FieldDescription id="request-assignee-note">
              {people.length === 0
                ? "No repair contacts yet."
                : "All your repair contacts are inactive."}{" "}
              <Button
                type="button"
                variant="link"
                className="h-auto p-0 align-baseline text-sm"
                onClick={() => setIsAddingContact(true)}
              >
                Add a contact
              </Button>{" "}
              to assign this repair now, or leave it as &ldquo;Nobody yet&rdquo;
              and assign someone later.
            </FieldDescription>
          )}
        </Field>

        <div className="grid gap-5 sm:grid-cols-2">
          <InputField
            id="request-cost"
            label="Cost"
            inputMode="decimal"
            prefix={PESO}
            placeholder="Not known yet"
            value={values.cost}
            error={errors.cost}
            onChange={(value) => setField("cost", value)}
          />
          <InputField
            id="request-cost-paid-on"
            label="You paid it on"
            type="date"
            value={values.costPaidOn}
            error={errors.costPaidOn}
            onChange={(value) => setField("costPaidOn", value)}
          />
        </div>

        {!isOnline && <OfflineSaveNotice actionLabel="save the request" />}

        {submitError && (
          <Alert variant="destructive">
            <CircleAlertIcon aria-hidden />
            <AlertDescription>
              Couldn&apos;t save the request. {submitError}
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

      {/* Outside the form: React bubbles the contact form's submit through the
        portal, which would also submit this one. */}
      <PersonFormDialog
        open={isAddingContact}
        onClose={() => setIsAddingContact(false)}
        onSaved={handleContactAdded}
      />
    </>
  );
};
