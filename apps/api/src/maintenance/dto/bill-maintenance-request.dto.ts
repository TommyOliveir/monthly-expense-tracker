import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Max,
  MaxLength,
} from 'class-validator';
import { IsCalendarDate } from '@/common/validators/is-calendar-date';
import { MAX_MONEY } from '@/common/validators/money';

export class BillMaintenanceRequestDto {
  // Defaults to the repair's cost.
  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  @Max(MAX_MONEY)
  amount?: number;

  @IsCalendarDate()
  dueDate: string;

  // Defaults to "Repair: <title>".
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  description?: string;
}
