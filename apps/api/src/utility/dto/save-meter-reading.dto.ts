import { MeterUtility } from '@prisma/client';
import {
  IsEnum,
  IsNumber,
  IsOptional,
  IsUUID,
  Max,
  Min,
} from 'class-validator';
import { YearMonthQueryDto } from '@/common/dto/year-month-query.dto';
import { IsCalendarDate } from '@/common/validators/is-calendar-date';

// Decimal(10, 2) readings and Decimal(10, 4) rates.
const MAX_READING = 99_999_999.99;
const MAX_RATE = 999_999.9999;

// One unit's reading for one utility in the month (year, month). Saving it
// again replaces it.
export class SaveMeterReadingDto extends YearMonthQueryDto {
  @IsUUID()
  unitId: string;

  @IsEnum(MeterUtility)
  utility: MeterUtility;

  // The day the meter was read; the lease covering it gets the bill.
  @IsCalendarDate()
  readOn: string;

  // When the bill is due; leave out to collect it with the lease's next rent
  // (its due day on or after readOn).
  @IsOptional()
  @IsCalendarDate()
  dueDate?: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(MAX_READING)
  previousReading: number;

  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(MAX_READING)
  currentReading: number;

  // Pesos per kWh or per cubic meter.
  @IsNumber({ maxDecimalPlaces: 4 })
  @Min(0)
  @Max(MAX_RATE)
  rate: number;
}
