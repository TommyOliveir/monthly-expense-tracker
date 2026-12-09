import { MaintenanceStatus } from '@prisma/client';

// Requests still waiting on a repair.
export const OPEN_MAINTENANCE_STATUSES = [
  MaintenanceStatus.OPEN,
  MaintenanceStatus.ASSIGNED,
  MaintenanceStatus.IN_PROGRESS,
];

/**
 * Assigning someone moves a new request to ASSIGNED, and removing the
 * assignee moves it back to OPEN. Other statuses stay as they are.
 */
export function statusForAssignee(
  status: MaintenanceStatus,
  assigneeId: string | null,
) {
  if (status === MaintenanceStatus.OPEN && assigneeId) {
    return MaintenanceStatus.ASSIGNED;
  }
  if (status === MaintenanceStatus.ASSIGNED && !assigneeId) {
    return MaintenanceStatus.OPEN;
  }
  return status;
}
