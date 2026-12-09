import { UnitStatus } from '@prisma/client';
import {
  IsBoolean,
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

// Decimal(12,2) holds up to 9,999,999,999.99.
const MAX_MONEY = 9_999_999_999.99;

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

  @IsOptional()
  @IsEnum(UnitStatus)
  status?: UnitStatus;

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
