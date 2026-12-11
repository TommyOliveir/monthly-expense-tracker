"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { MapPinIcon, SearchXIcon } from "lucide-react";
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
import { AttachmentSection } from "@/features/rentals/attachments/components/AttachmentSection";
import { DetailChip } from "@/features/rentals/shared/components/DetailChip";
import { DetailPageHeader } from "@/features/rentals/shared/components/DetailPageHeader";
import { useProperty } from "../hooks/useProperty";
import { useDeleteProperty } from "../hooks/useDeleteProperty";
import { formatPropertyAddress } from "../utils/propertyLabels";
import { PROPERTY_TYPE_STYLES } from "../utils/propertyTypeStyles";
import { PropertyFormDialog } from "./PropertyFormDialog";
import { PropertyTypeBadge } from "./PropertyTypeBadge";
import { PropertyUnitsSection } from "./PropertyUnitsSection";

interface IPropertyDetailScreenProps {
  propertyId: string;
}

const PAGE_CLASSES =
  "mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-4 pt-6 pb-12 sm:px-6 sm:pt-8 lg:px-8";

const PropertyDetailLoading = () => {
  const hint = useSlowLoadHint();

  return (
    <main role="status" className={PAGE_CLASSES}>
      <span className="sr-only">Loading the property…</span>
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
      <Skeleton className="h-40 rounded-xl" />
      <Skeleton className="h-32 rounded-xl" />
    </main>
  );
};

function isNotFound(error: unknown) {
  return error instanceof ApiError && error.status === HTTP_STATUS.NOT_FOUND;
}

export const PropertyDetailScreen = ({
  propertyId,
}: IPropertyDetailScreenProps) => {
  const router = useRouter();
  const { property, isPropertyLoading, propertyError, refetchProperty } =
    useProperty(propertyId);
  const { deleteProperty, isDeletingProperty } = useDeleteProperty();
  const [isEditOpen, setIsEditOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);

  if (isPropertyLoading) return <PropertyDetailLoading />;

  if (!property) {
    return (
      <main className={PAGE_CLASSES}>
        <BackLink href="/properties" label="Back to properties" />
        {isNotFound(propertyError) ? (
          <Empty className="border">
            <EmptyHeader>
              <EmptyMedia variant="icon">
                <SearchXIcon aria-hidden />
              </EmptyMedia>
              <EmptyTitle>This property doesn&apos;t exist</EmptyTitle>
            </EmptyHeader>
            <EmptyContent>
              <Link href="/properties" className={buttonVariants()}>
                See all properties
              </Link>
            </EmptyContent>
          </Empty>
        ) : (
          <RetryAlert
            variant="destructive"
            title="Couldn't load the property"
            description={getErrorMessage(propertyError)}
            onRetry={() => refetchProperty()}
          />
        )}
      </main>
    );
  }

  const handleConfirmDelete = () => {
    deleteProperty(property.id, {
      onSuccess: () => {
        toast.success(`Deleted ${property.name}`);
        router.push("/properties");
      },
      onError: (error) =>
        toast.error("Couldn't delete the property.", {
          description: getErrorMessage(error),
        }),
    });
  };

  return (
    <main className={PAGE_CLASSES}>
      <div className="flex flex-col gap-3">
        <BackLink href="/properties" label="Back to properties" />
        {propertyError && (
          <RetryAlert
            variant="default"
            title="Couldn't refresh. Showing your saved data."
            description={getErrorMessage(propertyError)}
            onRetry={() => refetchProperty()}
          />
        )}
        <DetailPageHeader
          panelClass={PROPERTY_TYPE_STYLES[property.type].panelClass}
          badge={<PropertyTypeBadge type={property.type} />}
          title={property.name}
          onEdit={() => setIsEditOpen(true)}
          onDelete={() => setIsDeleteOpen(true)}
        >
          <ul aria-label="Address" className="flex flex-wrap gap-2">
            <DetailChip>
              <MapPinIcon aria-hidden />
              {formatPropertyAddress(property)}, {property.province}
            </DetailChip>
          </ul>
          {property.notes && (
            <p className="max-w-prose text-sm whitespace-pre-line">
              {property.notes}
            </p>
          )}
        </DetailPageHeader>
      </div>

      <PropertyUnitsSection propertyId={property.id} units={property.units} />

      <AttachmentSection
        title="Photos"
        emptyText="No photos yet. Add some before each move-in."
        uploadLabel="Add photos"
        kind="PROPERTY_PHOTO"
        parentType="PROPERTY"
        parentId={property.id}
      />

      <AttachmentSection
        title="Documents"
        emptyText="No documents yet. Keep the title, tax declaration or association papers here."
        uploadLabel="Add documents"
        kind="PROPERTY_DOCUMENT"
        parentType="PROPERTY"
        parentId={property.id}
      />

      <PropertyFormDialog
        open={isEditOpen}
        onClose={() => setIsEditOpen(false)}
        property={property}
      />

      <AlertDialog
        open={isDeleteOpen}
        onOpenChange={(nextOpen) => !nextOpen && setIsDeleteOpen(false)}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete {property.name}?</AlertDialogTitle>
            <AlertDialogDescription>
              Its units, photos and documents are deleted too. This can&apos;t
              be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeletingProperty}>
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              variant="destructive"
              onClick={handleConfirmDelete}
              disabled={isDeletingProperty}
            >
              {isDeletingProperty ? "Deleting…" : "Delete property"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </main>
  );
};
