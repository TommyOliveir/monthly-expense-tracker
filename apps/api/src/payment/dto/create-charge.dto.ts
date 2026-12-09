import {
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  IsUUID,
  Max,
  MaxLength,
} from 'class-validator';
import { IsCalendarDate } from '@/common/validators/is-calendar-date';
import { MAX_MONEY } from '@/common/validators/money';

// A bill added by hand (electricity, water, dues, damages). Set exactly one
// of leaseId and stayId.
export class CreateChargeDto {
  @IsOptional()
  @IsUUID()
  leaseId?: string;

  @IsOptional()
  @IsUUID()
  stayId?: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  description: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  @Max(MAX_MONEY)
  amount: number;

  @IsCalendarDate()
  dueDate: string;
}
