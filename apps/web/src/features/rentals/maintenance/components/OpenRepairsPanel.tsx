"use client";

import Link from "next/link";
import { WrenchIcon } from "lucide-react";
import { Skeleton } from "@/shared/components/ui/skeleton";
import { RetryAlert } from "@/shared/components/RetryAlert";
import { formatManilaDate } from "@/shared/lib/format";
import { getErrorMessage } from "@/shared/lib/getErrorMessage";
import { useMaintenanceRequests } from "../hooks/useMaintenanceRequests";
import { getOpenRequests } from "../utils/maintenanceRequests";
import { MaintenanceStatusBadge } from "./MaintenanceStatusBadge";
import { UnitName } from "@/features/rentals/shared/components/UnitName";

// The rest are a click away on the maintenance page.
const MAX_SHOWN = 5;

/** Repairs still waiting, most pressing first. */
export const OpenRepairsPanel = () => {
  const { requests, isRequestsLoading, requestsError, refetchRequests } =
    useMaintenanceRequests();
  const openRequests = getOpenRequests(requests);

  const renderContent = () => {
    if (isRequestsLoading) return <Skeleton className="h-24 rounded-xl" />;
    if (requestsError && requests.length === 0) {
      return (
        <RetryAlert
          variant="destructive"
          title="Couldn't load repairs"
          description={getErrorMessage(requestsError)}
          onRetry={() => refetchRequests()}
        />
      );
    }
    if (openRequests.length === 0) {
      return (
        <p className="text-sm text-muted-foreground">No repairs are waiting.</p>
      );
    }
    return (
      <ul className="divide-y rounded-xl border bg-card">
        {openRequests.slice(0, MAX_SHOWN).map((request) => (
          <li
            key={request.id}
            className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-3"
          >
            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="font-medium">
                {request.title}
                {request.priority === "URGENT" && (
                  <span className="text-destructive"> · Urgent</span>
                )}
              </span>
              <span className="text-sm text-muted-foreground">
                <UnitName
                  label={request.unit.label}
                  propertyName={request.unit.property.name}
                />{" "}
                · reported {formatManilaDate(request.reportedOn)}
              </span>
            </div>
            <MaintenanceStatusBadge status={request.status} />
          </li>
        ))}
      </ul>
    );
  };

  return (
    <section aria-label="Open repairs" className="flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 font-display text-xl font-medium">
          <WrenchIcon aria-hidden className="size-5 text-destructive" />
          Open repairs
        </h2>
        <Link
          href="/maintenance"
          className="text-sm font-medium underline-offset-4 hover:underline"
        >
          {openRequests.length > MAX_SHOWN
            ? `See all ${openRequests.length}`
            : "Go to maintenance"}
        </Link>
      </div>
      {renderContent()}
    </section>
  );
};
