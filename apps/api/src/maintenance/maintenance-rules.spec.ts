import { MaintenanceStatus } from '@prisma/client';
import { statusForAssignee } from './maintenance-rules';

describe('statusForAssignee', () => {
  it('should move an open request to assigned once someone takes it', () => {
    expect(statusForAssignee(MaintenanceStatus.OPEN, 'person-1')).toBe(
      MaintenanceStatus.ASSIGNED,
    );
  });

  it('should move an assigned request back to open without an assignee', () => {
    expect(statusForAssignee(MaintenanceStatus.ASSIGNED, null)).toBe(
      MaintenanceStatus.OPEN,
    );
  });

  it.each([
    MaintenanceStatus.IN_PROGRESS,
    MaintenanceStatus.DONE,
    MaintenanceStatus.CANCELLED,
  ])('should keep %s whoever is assigned', (status) => {
    expect(statusForAssignee(status, null)).toBe(status);
    expect(statusForAssignee(status, 'person-1')).toBe(status);
  });
});
