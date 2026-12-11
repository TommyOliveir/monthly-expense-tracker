import { IsNumber, IsOptional, IsUUID, Max, Min } from 'class-validator';
import { YearMonthQueryDto } from '@/common/dto/year-month-query.dto';
import { IsCalendarDate } from '@/common/validators/is-calendar-date';
import { MAX_MONEY } from '@/common/validators/money';

// One unit's internet bill for the month (year, month). Saving it again
// replaces it.
export class SaveInternetBillDto extends YearMonthQueryDto {
  @IsUUID()
  unitId: string;

  // The day it is billed; the lease covering it gets the charge.
  @IsCalendarDate()
  billedOn: string;

  // When the charge is due; leave out to collect it with the lease's next
  // rent (its due day on or after billedOn).
  @IsOptional()
  @IsCalendarDate()
  dueDate?: string;

  // Pesos for the month. 0 keeps the bill without charging the tenant.
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(MAX_MONEY)
  amount: number;
}
