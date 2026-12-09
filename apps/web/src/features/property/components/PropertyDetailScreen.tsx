"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowLeftIcon,
  MapPinIcon,
  PencilIcon,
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
import { Badge } from "@/shared/components/ui/badge";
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
import { AttachmentSection } from "@/features/attachments/components/AttachmentSection";
import { useProperty } from "../hooks/useProperty";
import { useDeleteProperty } from "../hooks/useDeleteProperty";
import {
  formatPropertyAddress,
  PROPERTY_TYPE_LABELS,
} from "../utils/propertyLabels";
import { PropertyFormDialog } from "./PropertyFormDialog";
import { PropertyUnitsSection } from "./PropertyUnitsSection";

interface IPropertyDetailScreenProps {
  propertyId: string;
}

const PAGE_CLASSES =
  "mx-auto flex w-full max-w-5xl flex-1 flex-col gap-8 px-4 pt-6 pb-12 sm:px-6 sm:pt-8 lg:px-8";

const BackLink = () => {
  return (
    <Link
      href="/properties"
      className={buttonVariants({
        variant: "ghost",
        className: "-ml-3 h-9 w-fit px-3 text-muted-foreground",
      })}
    >
      <ArrowLeftIcon aria-hidden />
      Properties
    </Link>
  );
};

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
        <BackLink />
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
        <BackLink />
        {propertyError && (
          <RetryAlert
            variant="default"
            title="Couldn't refresh. Showing your saved data."
            description={getErrorMessage(propertyError)}
            onRetry={() => refetchProperty()}
          />
        )}
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div className="flex min-w-0 flex-col gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="font-display text-3xl font-medium tracking-tight sm:text-4xl">
                {property.name}
              </h1>
              <Badge variant="outline">
                {PROPERTY_TYPE_LABELS[property.type]}
              </Badge>
            </div>
            <p className="flex items-start gap-1.5 text-muted-foreground">
              <MapPinIcon aria-hidden className="mt-1 size-4 shrink-0" />
              {formatPropertyAddress(property)}, {property.province}
            </p>
            {property.notes && (
              <p className="max-w-prose text-sm whitespace-pre-line">
                {property.notes}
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
