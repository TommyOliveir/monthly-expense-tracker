import { MaintenancePriority } from '@prisma/client';
import {
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { IsCalendarDate } from '@/common/validators/is-calendar-date';
import { MAX_MONEY } from '@/common/validators/money';

export class CreateMaintenanceRequestDto {
  @IsUUID()
  unitId: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  title: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  description?: string | null;

  @IsOptional()
  @IsEnum(MaintenancePriority)
  priority?: MaintenancePriority;

  // Defaults to today in Manila.
  @IsOptional()
  @IsCalendarDate()
  reportedOn?: string;

  @IsOptional()
  @IsCalendarDate()
  scheduledOn?: string | null;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(MAX_MONEY)
  cost?: number | null;

  // Needs a cost.
  @IsOptional()
  @IsCalendarDate()
  costPaidOn?: string | null;

  // The tenant who reported it.
  @IsOptional()
  @IsUUID()
  tenantId?: string | null;

  @IsOptional()
  @IsUUID()
  assigneeId?: string | null;
}
