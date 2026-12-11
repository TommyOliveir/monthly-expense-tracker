"use client";

import { useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { PlusIcon, XIcon } from "lucide-react";
import { toast } from "sonner";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/shared/components/ui/alert-dialog";
import { Button } from "@/shared/components/ui/button";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { Spinner } from "@/shared/components/ui/spinner";
import { RetryAlert } from "@/shared/components/RetryAlert";
import { useSlowLoadHint } from "@/shared/hooks/useSlowLoadHint";
import { getErrorMessage } from "@/shared/lib/getErrorMessage";
import { useProperties } from "@/features/rentals/property/hooks/useProperties";
import type {
  IMaintenanceRequest,
  MaintenanceStatus,
} from "../types/maintenance";
import { useDeleteMaintenanceRequest } from "../hooks/useDeleteMaintenanceRequest";
import { useMaintenanceRequests } from "../hooks/useMaintenanceRequests";
import { useSetMaintenanceStatus } from "../hooks/useSetMaintenanceStatus";
import { STATUS_LABELS } from "../utils/maintenanceLabels";
import {
  filterRequestsByUnit,
  groupRequests,
} from "../utils/maintenanceRequests";
import { BillTenantDialog } from "./BillTenantDialog";
import { PeopleDirectory } from "./PeopleDirectory";
import { PhotosDialog } from "./PhotosDialog";
import { RequestBoard } from "./RequestBoard";
import { RequestCard } from "./RequestCard";
import { RequestFormDialog } from "./RequestFormDialog";

// `?unit=<id>` shows one unit's requests; the unit list links here.
const UNIT_PARAM = "unit";

interface IRequestDialogState {
  open: boolean;
  // The request being edited; undefined while reporting one.
  request?: IMaintenanceRequest;
}

const RequestsLoading = () => {
  const hint = useSlowLoadHint();

  return (
    <div role="status" className="flex flex-col gap-3">
      <span className="sr-only">Loading repair requests…</span>
      {hint && (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Spinner aria-hidden className="size-3.5 shrink-0" />
          {hint}
        </p>
      )}
      <div className="grid gap-4 lg:grid-cols-3">
        <Skeleton className="h-48 rounded-2xl" />
        <Skeleton className="h-48 rounded-2xl" />
        <Skeleton className="h-48 rounded-2xl" />
      </div>
    </div>
  );
};

export const MaintenanceScreen = () => {
  const searchParams = useSearchParams();
  const router = useRouter();
  const pathname = usePathname();
  const { requests, isRequestsLoading, requestsError, refetchRequests } =
    useMaintenanceRequests();
  const { properties } = useProperties();
  const { setRequestStatus } = useSetMaintenanceStatus();
  const { deleteRequest, isDeletingRequest } = useDeleteMaintenanceRequest();
  const [requestDialog, setRequestDialog] = useState<IRequestDialogState>({
    open: false,
  });
  const [photosRequest, setPhotosRequest] =
    useState<IMaintenanceRequest | null>(null);
  const [billingRequest, setBillingRequest] =
    useState<IMaintenanceRequest | null>(null);
  const [pendingDelete, setPendingDelete] =
    useState<IMaintenanceRequest | null>(null);

  const unitId = searchParams.get(UNIT_PARAM);
  const filteredProperty = properties.find((property) =>
    property.units.some((unit) => unit.id === unitId),
  );
  const filteredUnit = filteredProperty?.units.find(
    (unit) => unit.id === unitId,
  );
  const { columns, closed } = groupRequests(
    filterRequestsByUnit(requests, unitId),
  );

  const handleStatusChange = (
    request: IMaintenanceRequest,
    status: MaintenanceStatus,
  ) => {
    setRequestStatus(
      { id: request.id, payload: { status } },
      {
        onSuccess: (saved) =>
          toast.success(`${saved.title}: ${STATUS_LABELS[saved.status]}`),
        onError: (error) =>
          toast.error("Couldn't update the request.", {
            description: getErrorMessage(error),
          }),
      },
    );
  };

  const handleConfirmDelete = () => {
    if (!pendingDelete) return;
    deleteRequest(pendingDelete.id, {
      onSuccess: () => {
        toast.success(`${pendingDelete.title} deleted`);
        setPendingDelete(null);
      },
      onError: (error) =>
        toast.error("Couldn't delete the request.", {
          description: getErrorMessage(error),
        }),
    });
  };

  const cardActions = {
    onStatusChange: handleStatusChange,
    onEdit: (request: IMaintenanceRequest) =>
      setRequestDialog({ open: true, request }),
    onViewPhotos: setPhotosRequest,
    onBill: setBillingRequest,
    onDelete: setPendingDelete,
  };

  const renderRequests = () => {
    if (isRequestsLoading) return <RequestsLoading />;
    if (requestsError && requests.length === 0) {
      return (
        <RetryAlert
          variant="destructive"
          title="Couldn't load repair requests"
          description={getErrorMessage(requestsError)}
          onRetry={() => refetchRequests()}
        />
      );
    }
    return (
      <div className="flex flex-col gap-8">
        {/* A failed refresh must not hide the saved data already on screen. */}
        {requestsError && (
          <RetryAlert
            variant="default"
            title="Couldn't refresh. Showing your saved data."
            description={getErrorMessage(requestsError)}
            onRetry={() => refetchRequests()}
          />
        )}
        <RequestBoard columns={columns} {...cardActions} />
        {closed.length > 0 && (
          <section
            aria-label="Done and cancelled"
            className="flex flex-col gap-3"
          >
            <h2 className="font-display text-xl font-medium">
              Done and cancelled
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {closed.map((request) => (
                <RequestCard
                  key={request.id}
                  request={request}
                  showStatus
                  {...cardActions}
                />
              ))}
            </div>
          </section>
        )}
      </div>
    );
  };

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-8 px-4 pt-6 pb-12 sm:px-6 sm:pt-8 lg:px-8">
      <header className="flex flex-col gap-1">
        <p className="text-sm text-muted-foreground">Rentals · Maintenance</p>
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
          <h1 className="font-display text-3xl font-medium tracking-tight sm:text-4xl">
            Repairs
          </h1>
          <Button
            className="h-10 px-4"
            onClick={() => setRequestDialog({ open: true })}
          >
            <PlusIcon aria-hidden />
            Report a repair
          </Button>
        </div>
        {unitId && (
          <div className="flex flex-wrap items-center gap-2 pt-2 text-sm">
            <span className="text-muted-foreground">
              Showing{" "}
              {filteredUnit && filteredProperty
                ? `Unit ${filteredUnit.label} · ${filteredProperty.name}`
                : "one unit"}
            </span>
            <Button
              size="sm"
              variant="ghost"
              className="h-8"
              onClick={() => router.push(pathname, { scroll: false })}
            >
              <XIcon aria-hidden />
              Show all units
            </Button>
          </div>
        )}
      </header>

      {renderRequests()}

      <PeopleDirectory />

      <RequestFormDialog
        open={requestDialog.open}
        onClose={() => setRequestDialog({ open: false })}
        request={requestDialog.request}
        unitId={filteredUnit?.id}
      />
      <PhotosDialog
        open={photosRequest !== null}
        onClose={() => setPhotosRequest(null)}
        request={photosRequest}
      />
      <BillTenantDialog
        open={billingRequest !== null}
        onClose={() => setBillingRequest(null)}
        request={billingRequest}
      />

      <AlertDialog
        open={pendingDelete !== null}
        onOpenChange={(nextOpen) => !nextOpen && setPendingDelete(null)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {pendingDelete?.title}?</AlertDialogTitle>
            <AlertDialogDescription>
              Its photos are deleted too. A bill already sent to the tenant
              stays. This can&apos;t be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeletingRequest}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={isDeletingRequest}
            >
              {isDeletingRequest ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  );
};
