import { GovIdType, TenantType } from '@prisma/client';
import {
  IsEmail,
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { PHONE_PATTERN } from '@/common/validators/phone';

export class CreateTenantDto {
  // TENANT (leases) or GUEST (short stays); fixed once created.
  @IsOptional()
  @IsEnum(TenantType)
  type?: TenantType;

  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  fullName: string;

  @Matches(PHONE_PATTERN, { message: 'phone must be a phone number' })
  phone: string;

  @IsOptional()
  @IsEmail()
  @MaxLength(254)
  email?: string | null;

  @IsOptional()
  @IsEnum(GovIdType)
  govIdType?: GovIdType | null;

  // Only the last 4 characters of the ID are ever stored (Data Privacy Act).
  @IsOptional()
  @Matches(/^[A-Za-z0-9]{4}$/, {
    message: 'govIdLast4 must be the last 4 letters or digits of the ID',
  })
  govIdLast4?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string | null;
}
