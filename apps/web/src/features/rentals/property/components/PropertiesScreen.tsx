"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Building2Icon, PlusIcon } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/shared/components/ui/empty";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { Spinner } from "@/shared/components/ui/spinner";
import { RetryAlert } from "@/shared/components/RetryAlert";
import { useSlowLoadHint } from "@/shared/hooks/useSlowLoadHint";
import { getErrorMessage } from "@/shared/lib/getErrorMessage";
import { useProperties } from "../hooks/useProperties";
import { PropertyFormDialog } from "./PropertyFormDialog";
import { PropertyList } from "./PropertyList";

const PropertyListLoading = () => {
  const hint = useSlowLoadHint();

  return (
    <div role="status" className="flex flex-col gap-4">
      <span className="sr-only">Loading your properties…</span>
      {hint && (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Spinner aria-hidden className="size-3.5 shrink-0" />
          {hint}
        </p>
      )}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <Skeleton className="h-44 rounded-xl" />
        <Skeleton className="h-44 rounded-xl" />
        <Skeleton className="h-44 rounded-xl" />
      </div>
    </div>
  );
};

export const PropertiesScreen = () => {
  const router = useRouter();
  const {
    properties,
    isPropertiesLoading,
    propertiesError,
    refetchProperties,
  } = useProperties();
  const [isAddOpen, setIsAddOpen] = useState(false);

  const openAddDialog = () => setIsAddOpen(true);

  const renderContent = () => {
    if (isPropertiesLoading) return <PropertyListLoading />;

    if (propertiesError && properties.length === 0) {
      return (
        <RetryAlert
          variant="destructive"
          title="Couldn't load your properties"
          description={getErrorMessage(propertiesError)}
          onRetry={() => refetchProperties()}
        />
      );
    }

    if (properties.length === 0) {
      return (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Building2Icon aria-hidden />
            </EmptyMedia>
            <EmptyTitle>Add your first property</EmptyTitle>
            <EmptyDescription>
              A house, apartment, boarding house or condo you rent out. You can
              list its units, photos and papers next.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button className="h-10 px-4" onClick={openAddDialog}>
              <PlusIcon aria-hidden />
              Add property
            </Button>
          </EmptyContent>
        </Empty>
      );
    }

    return (
      <>
        {/* A failed refresh must not hide the saved data already on screen. */}
        {propertiesError && (
          <RetryAlert
            variant="default"
            title="Couldn't refresh. Showing your saved data."
            description={getErrorMessage(propertiesError)}
            onRetry={() => refetchProperties()}
          />
        )}
        <PropertyList properties={properties} />
      </>
    );
  };

  return (
    <main className="mx-auto flex w-full max-w-6xl flex-1 flex-col gap-6 px-4 pt-6 pb-12 sm:px-6 sm:pt-8 lg:px-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">Rentals</p>
          <h1 className="font-display text-3xl font-medium tracking-tight sm:text-4xl">
            Properties
          </h1>
        </div>
        {properties.length > 0 && (
          <Button className="h-10 px-4" onClick={openAddDialog}>
            <PlusIcon aria-hidden />
            Add property
          </Button>
        )}
      </header>

      {renderContent()}

      <PropertyFormDialog
        open={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        onSaved={(property) => router.push(`/properties/${property.id}`)}
      />
    </main>
  );
};
