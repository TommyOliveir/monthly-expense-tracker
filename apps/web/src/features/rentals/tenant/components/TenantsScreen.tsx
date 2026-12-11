"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { PlusIcon, SearchIcon, UsersIcon } from "lucide-react";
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
import { useTenants } from "../hooks/useTenants";
import { filterTenants } from "../utils/tenantLabels";
import { TenantFormDialog } from "./TenantFormDialog";
import { TenantList } from "./TenantList";

const TenantListLoading = () => {
  const hint = useSlowLoadHint();

  return (
    <div role="status" className="flex flex-col gap-4">
      <span className="sr-only">Loading your tenants…</span>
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

export const TenantsScreen = () => {
  const router = useRouter();
  const { tenants, isTenantsLoading, tenantsError, refetchTenants } =
    useTenants();
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [query, setQuery] = useState("");

  const openAddDialog = () => setIsAddOpen(true);
  const visibleTenants = filterTenants(tenants, query);

  const renderContent = () => {
    if (isTenantsLoading) return <TenantListLoading />;

    if (tenantsError && tenants.length === 0) {
      return (
        <RetryAlert
          variant="destructive"
          title="Couldn't load your tenants"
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
              <UsersIcon aria-hidden />
            </EmptyMedia>
            <EmptyTitle>Add your first tenant</EmptyTitle>
            <EmptyDescription>
              Monthly tenants and short-stay guests both start here. You add
              their lease or stay from their page.
            </EmptyDescription>
          </EmptyHeader>
          <EmptyContent>
            <Button className="h-10 px-4" onClick={openAddDialog}>
              <PlusIcon aria-hidden />
              Add tenant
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
            aria-label="Search tenants"
            placeholder="Search by name, phone or email"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </InputGroup>
        {visibleTenants.length > 0 ? (
          <TenantList tenants={visibleTenants} />
        ) : (
          <p className="text-sm text-muted-foreground">
            No tenant matches &ldquo;{query.trim()}&rdquo;.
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
            Tenants
          </h1>
        </div>
        {tenants.length > 0 && (
          <Button className="h-10 px-4" onClick={openAddDialog}>
            <PlusIcon aria-hidden />
            Add tenant
          </Button>
        )}
      </header>

      {renderContent()}

      <TenantFormDialog
        open={isAddOpen}
        onClose={() => setIsAddOpen(false)}
        onSaved={(tenant) => router.push(`/tenants/${tenant.id}`)}
      />
    </main>
  );
};
