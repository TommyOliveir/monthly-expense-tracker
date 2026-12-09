import { PaymentMethod } from '@prisma/client';
import {
  IsEnum,
  IsNumber,
  IsOptional,
  IsPositive,
  IsString,
  Max,
  MaxLength,
} from 'class-validator';
import { IsCalendarDate } from '@/common/validators/is-calendar-date';
import { MAX_MONEY } from '@/common/validators/money';

export class CreatePaymentDto {
  // Up to the charge's balance; a partial payment is fine.
  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  @Max(MAX_MONEY)
  amount: number;

  @IsCalendarDate()
  paidOn: string;

  @IsEnum(PaymentMethod)
  method: PaymentMethod;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  reference?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  notes?: string | null;
}
