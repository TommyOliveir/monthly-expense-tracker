import { MaintenanceStatus } from '@prisma/client';
import { IsEnum, IsOptional } from 'class-validator';
import { IsCalendarDate } from '@/common/validators/is-calendar-date';

export class SetMaintenanceStatusDto {
  @IsEnum(MaintenanceStatus)
  status: MaintenanceStatus;

  // For DONE; defaults to today in Manila.
  @IsOptional()
  @IsCalendarDate()
  completedOn?: string;
}
