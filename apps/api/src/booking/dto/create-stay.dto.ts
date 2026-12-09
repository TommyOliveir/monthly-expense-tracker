import { StaySource } from '@prisma/client';
import {
  IsEnum,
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

export class CreateStayDto {
  @IsUUID()
  unitId: string;

  @IsUUID()
  tenantId: string;

  @IsCalendarDate()
  checkIn: string;

  // The departure day: the unit is free again that day.
  @IsCalendarDate()
  checkOut: string;

  @IsNumber({ maxDecimalPlaces: 2 })
  @IsPositive()
  @Max(MAX_MONEY)
  nightlyRate: number;

  @IsOptional()
  @IsInt()
  @Min(1)
  @Max(50)
  guests?: number;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(MAX_MONEY)
  cleaningFee?: number;

  @IsOptional()
  @IsEnum(StaySource)
  source?: StaySource;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string | null;
}
