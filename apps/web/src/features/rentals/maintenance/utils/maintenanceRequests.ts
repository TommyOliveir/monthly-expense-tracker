import type {
  IMaintenanceRequest,
  MaintenancePriority,
  MaintenanceStatus,
} from "../types/maintenance";

// Columns of the board, left to right.
export const BOARD_STATUSES = ["OPEN", "ASSIGNED", "IN_PROGRESS"] as const;

type BoardStatus = (typeof BOARD_STATUSES)[number];

export type RequestColumns = Record<BoardStatus, IMaintenanceRequest[]>;

interface IStatusAction {
  status: MaintenanceStatus;
  label: string;
}

const PRIORITY_RANK: Record<MaintenancePriority, number> = {
  URGENT: 0,
  NORMAL: 1,
  LOW: 2,
};

// Urgent work first, then whatever has waited longest.
function compareOpenRequests(a: IMaintenanceRequest, b: IMaintenanceRequest) {
  return (
    PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] ||
    a.reportedOn.localeCompare(b.reportedOn)
  );
}

function isBoardStatus(status: MaintenanceStatus): status is BoardStatus {
  return (BOARD_STATUSES as readonly MaintenanceStatus[]).includes(status);
}

/**
 * Splits requests into the board's columns and the closed ones (done or
 * cancelled), which keep the API's newest-first order.
 */
export function groupRequests(requests: IMaintenanceRequest[]) {
  const columns: RequestColumns = {
    OPEN: [],
    ASSIGNED: [],
    IN_PROGRESS: [],
  };
  const closed: IMaintenanceRequest[] = [];

  for (const request of requests) {
    if (isBoardStatus(request.status)) {
      columns[request.status].push(request);
    } else {
      closed.push(request);
    }
  }
  for (const status of BOARD_STATUSES) {
    columns[status].sort(compareOpenRequests);
  }
  return { columns, closed };
}

/** Requests still waiting on a repair, urgent first, then oldest first. */
export function getOpenRequests(requests: IMaintenanceRequest[]) {
  return requests
    .filter((request) => isBoardStatus(request.status))
    .sort(compareOpenRequests);
}

export function filterRequestsByUnit(
  requests: IMaintenanceRequest[],
  unitId: string | null,
) {
  if (!unitId) return requests;
  return requests.filter((request) => request.unit.id === unitId);
}

/** Where a request can move next. Reopening goes back to the board. */
export function getStatusActions(
  request: IMaintenanceRequest,
): IStatusAction[] {
  switch (request.status) {
    case "OPEN":
    case "ASSIGNED":
      return [
        { status: "IN_PROGRESS", label: "Start work" },
        { status: "DONE", label: "Mark done" },
        { status: "CANCELLED", label: "Cancel request" },
      ];
    case "IN_PROGRESS":
      return [
        { status: "DONE", label: "Mark done" },
        { status: "CANCELLED", label: "Cancel request" },
      ];
    case "DONE":
    case "CANCELLED":
      return [
        {
          status: request.assignee ? "ASSIGNED" : "OPEN",
          label: "Reopen",
        },
      ];
  }
}

// Only the tenant who reported it can be billed, and only once.
export function canBillTenant(request: IMaintenanceRequest) {
  return (
    request.tenant !== null &&
    request.chargeId === null &&
    request.status !== "CANCELLED"
  );
}
