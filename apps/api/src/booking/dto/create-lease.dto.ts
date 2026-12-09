import {
  IsInt,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { IsCalendarDate } from '@/common/validators/is-calendar-date';
import { MAX_MONEY } from '@/common/validators/money';

export class CreateLeaseDto {
  @IsUUID()
  unitId: string;

  @IsUUID()
  tenantId: string;

  @IsCalendarDate()
  startDate: string;

  // Last day of the lease; leave out for an open-ended (month-to-month) lease.
  @IsOptional()
  @IsCalendarDate()
  endDate?: string | null;

  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  @Max(MAX_MONEY)
  monthlyRent: number;

  // Up to 28 so the due day exists in every month.
  @IsInt()
  @Min(1)
  @Max(28)
  dueDay: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(12)
  advanceMonths?: number;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(12)
  depositMonths?: number;

  // Defaults to depositMonths × monthlyRent.
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(MAX_MONEY)
  depositAmount?: number;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string | null;
}
