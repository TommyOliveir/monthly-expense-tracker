"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { SearchXIcon } from "lucide-react";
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
import { buttonVariants } from "@/shared/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/shared/components/ui/empty";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { Spinner } from "@/shared/components/ui/spinner";
import { ApiError } from "@/shared/api/client";
import { HTTP_STATUS } from "@/shared/api/httpCode";
import { RetryAlert } from "@/shared/components/RetryAlert";
import { BackLink } from "@/shared/components/BackLink";
import { useSlowLoadHint } from "@/shared/hooks/useSlowLoadHint";
import { getErrorMessage } from "@/shared/lib/getErrorMessage";
import type { TenantType } from "@/features/rentals/shared/types/booking";
import { TenantBookingsSection } from "@/features/rentals/booking/components/TenantBookingsSection";
import { useTenant } from "../hooks/useTenant";
import { useDeleteTenant } from "../hooks/useDeleteTenant";
import { TENANT_TYPE_TEXT } from "../utils/tenantLabels";
import { EmergencyContactsSection } from "./EmergencyContactsSection";
import { TenantFormDialog } from "./TenantFormDialog";
import { TenantProfileHeader } from "./TenantProfileHeader";

interface ITenantDetailScreenProps {
  tenantId: string;
  // The page it was opened from, for the text shown until it loads; then the
  // person's own type is used.
  type: TenantType;
}

interface ITenantDetailLoadingProps {
  singular: string;
}

const PAGE_CLASSES =
  "mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-4 pt-6 pb-12 sm:px-6 sm:pt-8 lg:px-8";

const TenantDetailLoading = ({ singular }: ITenantDetailLoadingProps) => {
  const hint = useSlowLoadHint();

  return (
    <main role="status" className={PAGE_CLASSES}>
      <span className="sr-only">Loading the {singular}…</span>
      {hint && (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Spinner aria-hidden className="size-3.5 shrink-0" />
          {hint}
        </p>
      )}
      <div className="flex flex-col gap-2">
        <Skeleton className="h-10 w-72" />
        <Skeleton className="h-4 w-56" />
      </div>
      <Skeleton className="h-32 rounded-xl" />
      <Skeleton className="h-40 rounded-xl" />
    </main>
  );
};

function isNotFound(error: unknown) {
  return error instanceof ApiError && error.status === HTTP_STATUS.NOT_FOUND;
}

export const TenantDetailScreen = ({
  tenantId,
  type,
}: ITenantDetailScreenProps) => {
  const router = useRouter();
  const { tenant, isTenantLoading, tenantError, refetchTenant } =
    useTenant(tenantId);
  const { deleteTenant, isDeletingTenant } = useDeleteTenant();
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  const pageText = TENANT_TYPE_TEXT[type];
  if (isTenantLoading) {
    return <TenantDetailLoading singular={pageText.singular} />;
  }

  if (!tenant) {
    return (
      <main className={PAGE_CLASSES}>
        <BackLink
          href={pageText.listPath}
          label={`Back to ${pageText.plural.toLowerCase()}`}
        />
        {isNotFound(tenantError) ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <SearchXIcon aria-hidden />
              </EmptyMedia>
              <EmptyTitle>
                This {pageText.singular} doesn&apos;t exist
              </EmptyTitle>
            </EmptyHeader>
            <EmptyContent>
              <Link href={pageText.listPath} className={buttonVariants()}>
                See all {pageText.plural.toLowerCase()}
              </Link>
            </EmptyContent>
          </Empty>
        ) : (
          <RetryAlert
            variant="destructive"
            title={`Couldn't load the ${pageText.singular}`}
            description={getErrorMessage(tenantError)}
            onRetry={() => refetchTenant()}
          />
        )}
      </main>
    );
  }

  const { singular, plural, listPath } = TENANT_TYPE_TEXT[tenant.type];
  const isGuest = tenant.type === "GUEST";
  const hasBookings = tenant.leases.length > 0 || tenant.stays.length > 0;

  const handleConfirmDelete = () => {
    deleteTenant(tenant.id, {
      onSuccess: () => {
        toast.success(`Deleted ${tenant.fullName}`);
        router.push(listPath);
      },
      onError: (error) =>
        toast.error(`Couldn't delete the ${singular}.`, {
          description: getErrorMessage(error),
        }),
    });
  };

  return (
    <main className={PAGE_CLASSES}>
      <div className="flex flex-col gap-3">
        <BackLink href={listPath} label={`Back to ${plural.toLowerCase()}`} />
        {tenantError && (
          <RetryAlert
            variant="default"
            title="Couldn't refresh. Showing your saved data."
            description={getErrorMessage(tenantError)}
            onRetry={() => refetchTenant()}
          />
        )}
        <TenantProfileHeader
          tenant={tenant}
          onEdit={() => setIsEditOpen(true)}
          onDelete={() => setIsDeleteOpen(true)}
        />
      </div>

      <TenantBookingsSection
        tenantId={tenant.id}
        type={tenant.type}
        leases={tenant.leases}
        stays={tenant.stays}
      />

      {/* Short stays don't keep emergency contacts. */}
      {!isGuest && (
        <EmergencyContactsSection
          tenantId={tenant.id}
          contacts={tenant.emergencyContacts}
        />
      )}

      <TenantFormDialog
        open={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        type={tenant.type}
        tenant={tenant}
      />

      <AlertDialog
        open={isDeleteOpen}
        onOpenChange={(nextOpen) => !nextOpen && setIsDeleteOpen(false)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {tenant.fullName}?</AlertDialogTitle>
            <AlertDialogDescription>
              {hasBookings &&
                `Delete their ${isGuest ? "stays" : "leases"} first: a ${singular} with rental history can't be deleted.`}
              {!hasBookings &&
                (isGuest
                  ? "This can't be undone."
                  : "Their emergency contacts are deleted too. This can't be undone.")}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeletingTenant}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={isDeletingTenant || hasBookings}
            >
              {isDeletingTenant ? "Deleting…" : `Delete ${singular}`}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  );
};
