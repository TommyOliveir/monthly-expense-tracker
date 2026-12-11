import { UnitStatus } from '@prisma/client';
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';
import { MAX_MONEY } from '@/common/validators/money';

const MANUAL_UNIT_STATUSES = [
  UnitStatus.VACANT,
  UnitStatus.MAINTENANCE,
  UnitStatus.UNLISTED,
] as const;
type ManualUnitStatus = (typeof MANUAL_UNIT_STATUSES)[number];

export class CreateUnitDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  label: string;

  @IsOptional()
  @IsInt()
  @Min(-10)
  @Max(200)
  floor?: number | null;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(999_999.99) // Decimal(8,2)
  areaSqm?: number | null;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(50)
  bedrooms?: number | null;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(50)
  bathrooms?: number | null;

  @IsOptional()
  @IsBoolean()
  furnished?: boolean;

  // Its own sub-meters, billed from monthly readings (Utilities page).
  @IsOptional()
  @IsBoolean()
  hasElectricMeter?: boolean;

  @IsOptional()
  @IsBoolean()
  hasWaterMeter?: boolean;

  // Internet the owner provides, billed monthly (Utilities page).
  @IsOptional()
  @IsBoolean()
  hasInternet?: boolean;

  // OCCUPIED comes from leases and stays, so it can't be set by hand.
  @IsOptional()
  @IsIn(MANUAL_UNIT_STATUSES)
  status?: ManualUnitStatus;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(MAX_MONEY)
  defaultMonthlyRent?: number | null;

  @IsOptional()
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  @Max(MAX_MONEY)
  defaultNightlyRate?: number | null;
}
