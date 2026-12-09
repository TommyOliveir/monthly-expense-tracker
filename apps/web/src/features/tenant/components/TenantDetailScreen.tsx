"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeftIcon,
  IdCardIcon,
  MailIcon,
  PencilIcon,
  PhoneIcon,
  SearchXIcon,
  Trash2Icon,
} from "lucide-react";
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
import { Button, buttonVariants } from "@/shared/components/ui/button";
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
import { useSlowLoadHint } from "@/shared/hooks/useSlowLoadHint";
import { getErrorMessage } from "@/shared/lib/getErrorMessage";
import { TenantBookingsSection } from "@/features/booking/components/TenantBookingsSection";
import { useTenant } from "../hooks/useTenant";
import { useDeleteTenant } from "../hooks/useDeleteTenant";
import { describeGovId } from "../utils/tenantLabels";
import { EmergencyContactsSection } from "./EmergencyContactsSection";
import { TenantFormDialog } from "./TenantFormDialog";

interface ITenantDetailScreenProps {
  tenantId: string;
}

const PAGE_CLASSES =
  "mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-4 pt-6 pb-12 sm:px-6 sm:pt-8 lg:px-8";

const BackLink = () => {
  return (
    <Link
      href="/tenants"
      className={buttonVariants({
        variant: "ghost",
        className: "-ml-3 h-9 w-fit px-3 text-muted-foreground",
      })}
    >
      <ArrowLeftIcon aria-hidden />
      Tenants
    </Link>
  );
};

const TenantDetailLoading = () => {
  const hint = useSlowLoadHint();

  return (
    <main role="status" className={PAGE_CLASSES}>
      <span className="sr-only">Loading the tenant…</span>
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

export const TenantDetailScreen = ({ tenantId }: ITenantDetailScreenProps) => {
  const router = useRouter();
  const { tenant, isTenantLoading, tenantError, refetchTenant } =
    useTenant(tenantId);
  const { deleteTenant, isDeletingTenant } = useDeleteTenant();
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  if (isTenantLoading) return <TenantDetailLoading />;

  if (!tenant) {
    return (
      <main className={PAGE_CLASSES}>
        <BackLink />
        {isNotFound(tenantError) ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <SearchXIcon aria-hidden />
              </EmptyMedia>
              <EmptyTitle>This tenant doesn&apos;t exist</EmptyTitle>
            </EmptyHeader>
            <EmptyContent>
              <Link href="/tenants" className={buttonVariants()}>
                See all tenants
              </Link>
            </EmptyContent>
          </Empty>
        ) : (
          <RetryAlert
            variant="destructive"
            title="Couldn't load the tenant"
            description={getErrorMessage(tenantError)}
            onRetry={() => refetchTenant()}
          />
        )}
      </main>
    );
  }

  const govId = describeGovId(tenant);
  const hasBookings = tenant.leases.length > 0 || tenant.stays.length > 0;

  const handleConfirmDelete = () => {
    deleteTenant(tenant.id, {
      onSuccess: () => {
        toast.success(`Deleted ${tenant.fullName}`);
        router.push("/tenants");
      },
      onError: (error) =>
        toast.error("Couldn't delete the tenant.", {
          description: getErrorMessage(error),
        }),
    });
  };

  return (
    <main className={PAGE_CLASSES}>
      <div className="flex flex-col gap-3">
        <BackLink />
        {tenantError && (
          <RetryAlert
            variant="default"
            title="Couldn't refresh. Showing your saved data."
            description={getErrorMessage(tenantError)}
            onRetry={() => refetchTenant()}
          />
        )}
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 flex-col gap-2">
            <h1 className="font-display text-3xl font-medium tracking-tight sm:text-4xl">
              {tenant.fullName}
            </h1>
            <ul className="flex flex-wrap gap-x-5 gap-y-1 text-muted-foreground">
              <li>
                <a
                  href={`tel:${tenant.phone}`}
                  className="flex items-center gap-1.5 underline-offset-4 hover:underline"
                >
                  <PhoneIcon aria-hidden className="size-4" />
                  {tenant.phone}
                </a>
              </li>
              {tenant.email && (
                <li>
                  <a
                    href={`mailto:${tenant.email}`}
                    className="flex items-center gap-1.5 underline-offset-4 hover:underline"
                  >
                    <MailIcon aria-hidden className="size-4" />
                    {tenant.email}
                  </a>
                </li>
              )}
              {govId && (
                <li className="flex items-center gap-1.5">
                  <IdCardIcon aria-hidden className="size-4" />
                  {govId}
                </li>
              )}
            </ul>
            {tenant.notes && (
              <p className="max-w-prose text-sm whitespace-pre-line">
                {tenant.notes}
              </p>
            )}
          </div>
          <div className="flex gap-2">
            <Button
              variant="outline"
              className="h-10 px-4"
              onClick={() => setIsEditOpen(true)}
            >
              <PencilIcon aria-hidden />
              Edit
            </Button>
            <Button
              variant="outline"
              className="h-10 px-4 text-destructive"
              onClick={() => setIsDeleteOpen(true)}
            >
              <Trash2Icon aria-hidden />
              Delete
            </Button>
          </div>
        </header>
      </div>

      <TenantBookingsSection
        tenantId={tenant.id}
        leases={tenant.leases}
        stays={tenant.stays}
      />

      <EmergencyContactsSection
        tenantId={tenant.id}
        contacts={tenant.emergencyContacts}
      />

      <TenantFormDialog
        open={isEditOpen}
        onClose={() => setIsEditOpen(false)}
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
              {hasBookings
                ? "Delete their leases and stays first: a tenant with rental history can't be deleted."
                : "Their emergency contacts are deleted too. This can't be undone."}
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
              {isDeletingTenant ? "Deleting…" : "Delete tenant"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  );
};
