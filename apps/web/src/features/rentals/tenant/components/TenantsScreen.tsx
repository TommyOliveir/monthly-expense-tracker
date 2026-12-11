"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PlusIcon, SearchIcon } from "lucide-react";
import { Button } from "@/shared/components/ui/button";
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from "@/shared/components/ui/empty";
import {
  InputGroup,
  InputGroupAddon,
  InputGroupInput,
} from "@/shared/components/ui/input-group";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { Spinner } from "@/shared/components/ui/spinner";
import { RetryAlert } from "@/shared/components/RetryAlert";
import { useSlowLoadHint } from "@/shared/hooks/useSlowLoadHint";
import { getErrorMessage } from "@/shared/lib/getErrorMessage";
import { getPersonHref } from "@/features/rentals/shared/lib/personHref";
import type { TenantType } from "@/features/rentals/shared/types/booking";
import { useTenants } from "../hooks/useTenants";
import { filterTenants, TENANT_TYPE_TEXT } from "../utils/tenantLabels";
import { TenantFormDialog } from "./TenantFormDialog";
import { TenantList } from "./TenantList";

interface ITenantsScreenProps {
  // The Tenants page or the Guests page.
  type: TenantType;
}

interface ITenantListLoadingProps {
  plural: string;
}

const TenantListLoading = ({ plural }: ITenantListLoadingProps) => {
  const hint = useSlowLoadHint();

  return (
    <div role="status" className="flex flex-col gap-4">
      <span className="sr-only">Loading your {plural.toLowerCase()}…</span>
      {hint && (
        <p className="flex items-center gap-2 text-sm text-muted-foreground">
          <Spinner aria-hidden className="size-3.5 shrink-0" />
          {hint}
        </p>
      )}
      <Skeleton className="h-10 w-full max-w-sm" />
      <Skeleton className="h-64 rounded-xl" />
    </div>
  );
};

export const TenantsScreen = ({ type }: ITenantsScreenProps) => {
  const router = useRouter();
  const { tenants, isTenantsLoading, tenantsError, refetchTenants } =
    useTenants(type);
  const { plural, singular, emptyDescription, Icon } = TENANT_TYPE_TEXT[type];
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [query, setQuery] = useState("");

  const openAddDialog = () => setIsAddOpen(true);
  const visibleTenants = filterTenants(tenants, query);

  const renderContent = () => {
    if (isTenantsLoading) return <TenantListLoading plural={plural} />;

    if (tenantsError && tenants.length === 0) {
      return (
        <RetryAlert
          variant="destructive"
          title={`Couldn't load your ${plural.toLowerCase()}`}
          description={getErrorMessage(tenantsError)}
          onRetry={() => refetchTenants()}
        />
      );
    }

    if (tenants.length === 0) {
      return (
        <Empty className="border">
          <EmptyHeader>
            <EmptyMedia variant="icon">
              <Icon aria-hidden />
            </EmptyMedia>
            <EmptyTitle>Add your first {singular}</EmptyTitle>
            <EmptyDescription>{emptyDescription}</EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button className="h-10 px-4" onClick={openAddDialog}>
              <PlusIcon aria-hidden />
              Add {singular}
            </Button>
          </EmptyContent>
        </Empty>
      );
    }

    return (
      <div className="flex flex-col gap-4">
        {/* A failed refresh must not hide the saved data already on screen. */}
        {tenantsError && (
          <RetryAlert
            variant="default"
            title="Couldn't refresh. Showing your saved data."
            description={getErrorMessage(tenantsError)}
            onRetry={() => refetchTenants()}
          />
        )}
        <InputGroup className="h-10 max-w-sm">
          <InputGroupAddon>
            <SearchIcon aria-hidden />
          </InputGroupAddon>
          <InputGroupInput
            type="search"
            aria-label={`Search ${plural.toLowerCase()}`}
            placeholder="Search by name, phone or email"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </InputGroup>
        {visibleTenants.length > 0 ? (
          <TenantList tenants={visibleTenants} />
        ) : (
          <p className="text-sm text-muted-foreground">
            No {singular} matches &ldquo;{query.trim()}&rdquo;.
          </p>
        )}
      </div>
    );
  };

  return (
    <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col gap-6 px-4 pt-6 pb-12 sm:px-6 sm:pt-8 lg:px-8">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-muted-foreground">Rentals</p>
          <h1 className="font-display text-3xl font-medium tracking-tight sm:text-4xl">
            {plural}
          </h1>
        </div>
        {tenants.length > 0 && (
          <Button className="h-10 px-4" onClick={openAddDialog}>
            <PlusIcon aria-hidden />
            Add {singular}
          </Button>
        )}
      </header>

      {renderContent()}

      <TenantFormDialog
        open={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        type={type}
        onSaved={(tenant) => router.push(getPersonHref(tenant.type, tenant.id))}
      />
    </main>
  );
};
