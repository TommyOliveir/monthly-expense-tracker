import { MaintenanceTrade } from '@prisma/client';
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { PHONE_PATTERN } from '@/common/validators/phone';

export class CreateMaintenancePersonDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  name: string;

  @Matches(PHONE_PATTERN, { message: 'phone must be a phone number' })
  phone: string;

  @IsEnum(MaintenanceTrade)
  trade: MaintenanceTrade;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string | null;
}
